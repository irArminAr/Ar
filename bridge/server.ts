const UPSTREAM_BASE = "http://46.38.138.69:9000/";

const ALLOWED_MOUNTS = new Set([
  "8D.mp3",
  "Dariush.mp3",
  "Dep.mp3",
  "English-Remix.mp3",
  "English.mp3",
  "Fama-Remix.mp3",
  "GodPoori.mp3",
  "Kermanshah-Music.mp3",
  "Lo_Fi_Music.mp3",
  "Mahyar.mp3",
  "Pouria-Putak.mp3",
  "RadioJavan.mp3",
  "Rap-Remix.mp3",
  "Rap.mp3",
  "Russian.mp3",
  "Sogand.mp3",
  "SubMusic.mp3",
  "TmBax.mp3",
  "Turkish.mp3",
  "Viguen_Music.mp3",
  "Vinak_Music.mp3",
  "Welcome.mp3",
  "amirtataloo.mp3",
  "arabi.mp3",
  "aslerap.mp3",
  "aura.mp3",
  "bandari.mp3",
  "bigshaggy.mp3",
  "catchybeatz.mp3",
  "fadaei.mp3",
  "funk.mp3",
  "hamidsefat.mp3",
  "hayedeh.mp3",
  "hesamtiem.mp3",
  "hipapologist.mp3",
  "hiphop.mp3",
  "italian.mp3",
  "lori.mp3",
  "mohsenchavoshi.mp3",
  "mtx.mp3",
  "nedx.mp3",
  "old.mp3",
  "papaboyz.mp3",
  "pop.mp3",
  "rezapishro.mp3",
  "romantic.mp3",
  "saaren.mp3",
  "sadegh.mp3",
  "samilone.mp3",
  "sepehrkhalse.mp3",
  "shahinnajafi.mp3",
  "shayanyo.mp3",
  "shemroon.mp3",
  "shomali.mp3",
  "shooti.mp3",
  "tiem.mp3",
  "yas.mp3",
]);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Range, Content-Type",
  "Access-Control-Expose-Headers": "Accept-Ranges, Content-Length, Content-Range, Content-Type",
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function getMount(pathname: string): string | null {
  let name: string;
  try {
    name = decodeURIComponent(pathname.replace(/^\/+/, ""));
  } catch {
    return null;
  }
  if (!name || name.includes("/") || !ALLOWED_MOUNTS.has(name)) return null;
  return name;
}

async function waitBeforeRetry(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new Error("Client disconnected."));
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
      reject(new Error("Client disconnected."));
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

async function fetchOriginWithRetry(
  request: Request,
  url: string,
  init: RequestInit,
): Promise<Response> {
  const retryDelays = [400, 900];
  let lastError: unknown = new Error("Radio origin did not respond.");

  for (let attempt = 0; attempt < 3; attempt++) {
    if (request.signal.aborted) throw new Error("Client disconnected.");

    const controller = new AbortController();
    const abortFromClient = () => controller.abort(request.signal.reason);
    request.signal.addEventListener("abort", abortFromClient, { once: true });
    const connectionTimer = setTimeout(
      () => controller.abort(new Error("Radio origin connection timed out.")),
      12_000,
    );

    try {
      const response = await fetch(url, {
        ...init,
        signal: controller.signal,
      });

      if ((response.status === 429 || response.status >= 500) && attempt < 2) {
        lastError = new Error("Radio origin returned HTTP " + response.status + ".");
        await response.body?.cancel().catch(() => undefined);
      } else {
        return response;
      }
    } catch (error) {
      lastError = error;
      if (request.signal.aborted) throw error;
    } finally {
      clearTimeout(connectionTimer);
      request.signal.removeEventListener("abort", abortFromClient);
    }

    if (attempt < 2) {
      await waitBeforeRetry(retryDelays[attempt], request.signal);
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Radio origin connection failed.");
}

async function checkOrigin(mount: string): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  try {
    const upstream = await fetch(UPSTREAM_BASE + encodeURIComponent(mount), {
      method: "GET",
      headers: {
        "Icy-MetaData": "0",
        "Range": "bytes=0-16383",
        "User-Agent": "Ar-Music-HTTPS-Bridge/1.0",
      },
      signal: controller.signal,
    });

    if (!upstream.ok && upstream.status !== 206) {
      return json({
        ok: false,
        mount,
        upstreamStatus: upstream.status,
        message: "The Icecast origin did not return a successful response.",
      }, 502);
    }

    const reader = upstream.body?.getReader();
    if (!reader) {
      return json({ ok: false, mount, message: "The origin returned an empty body." }, 502);
    }

    const firstChunk = await reader.read();
    await reader.cancel().catch(() => undefined);

    if (!firstChunk.value || firstChunk.value.byteLength < 4) {
      return json({ ok: false, mount, message: "The origin returned too few audio bytes." }, 502);
    }

    return json({
      ok: true,
      mount,
      upstreamStatus: upstream.status,
      contentType: upstream.headers.get("content-type") || "unknown",
      bytesRead: firstChunk.value.byteLength,
    });
  } catch (error) {
    return json({
      ok: false,
      mount,
      message: error instanceof Error ? error.message : "Origin connection failed.",
    }, 502);
  } finally {
    clearTimeout(timeout);
  }
}

Bun.serve({
  hostname: "0.0.0.0",
  port: Number(Bun.env.PORT || 3000),
  async fetch(request) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (url.pathname === "/" && request.method === "GET") {
      return json({
        service: "Ar Music HTTPS Stream Bridge",
        status: "online",
        stations: ALLOWED_MOUNTS.size,
        endpoints: ["/health", "/__check/<station>.mp3", "/<station>.mp3"],
      });
    }

    if (url.pathname === "/health" && (request.method === "GET" || request.method === "HEAD")) {
      return json({
        ok: true,
        service: "Ar Music HTTPS Stream Bridge",
        stations: ALLOWED_MOUNTS.size,
      });
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      return json({ error: "Method not allowed." }, 405);
    }

    if (url.pathname.startsWith("/__check/")) {
      if (request.method !== "GET") return json({ error: "GET required for origin checks." }, 405);
      const mount = getMount(url.pathname.slice("/__check/".length));
      if (!mount) return json({ error: "Unknown station." }, 404);
      return checkOrigin(mount);
    }

    const mount = getMount(url.pathname);
    if (!mount) return json({ error: "Unknown station." }, 404);

    const upstreamHeaders = new Headers({
      "Icy-MetaData": "0",
      "User-Agent": "Ar-Music-HTTPS-Bridge/1.0",
    });
    const range = request.headers.get("range");
    if (range) upstreamHeaders.set("Range", range);

    try {
      const upstream = await fetchOriginWithRetry(
        request,
        UPSTREAM_BASE + encodeURIComponent(mount),
        {
          method: request.method,
          headers: upstreamHeaders,
        },
      );

      const headers = new Headers(corsHeaders);
      headers.set("Content-Type", upstream.headers.get("content-type") || "audio/mpeg");
      headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
      headers.set("Pragma", "no-cache");
      headers.set("Accept-Ranges", upstream.headers.get("accept-ranges") || "bytes");

      for (const name of ["content-length", "content-range"]) {
        const value = upstream.headers.get(name);
        if (value) headers.set(name, value);
      }

      if (!upstream.ok && upstream.status !== 206) {
        return json({
          error: "Icecast origin request failed.",
          upstreamStatus: upstream.status,
        }, 502);
      }

      return new Response(request.method === "HEAD" ? null : upstream.body, {
        status: upstream.status,
        headers,
      });
    } catch (error) {
      return json({
        error: "Could not connect to the Icecast origin.",
        detail: error instanceof Error ? error.message : "Unknown network error.",
      }, 502);
    }
  },
});

console.log(
  `Ar Music HTTPS Stream Bridge listening on 0.0.0.0:${Bun.env.PORT || 3000} with ${ALLOWED_MOUNTS.size} stations.`,
);
