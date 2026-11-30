/**
 * NOVA RADIO HTTPS stream bridge
 *
 * Deploy as a Cloudflare Worker. It only forwards the known NOVA radio
 * mount points to the supplied Icecast server, and streams bytes directly
 * without buffering the live audio in memory.
 */
const ORIGIN = "http://46.38.138.69:9000/";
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
  "yas.mp3"
]);

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
    "Access-Control-Allow-Headers": "Range, If-Range, Accept, Icy-MetaData",
    "Access-Control-Expose-Headers": "Content-Type, Content-Length, Content-Range, Accept-Ranges, icy-metaint, icy-name, icy-description, icy-genre",
    "Cache-Control": "no-store, no-cache, must-revalidate",
    "X-Content-Type-Options": "nosniff"
  };
}

export default {
  async fetch(request) {
    const headers = corsHeaders();
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method not allowed", { status: 405, headers });
    }

    const requestUrl = new URL(request.url);
    const mount = decodeURIComponent(requestUrl.pathname.replace(/^\/+/, ""));
    if (!ALLOWED_MOUNTS.has(mount)) {
      return new Response("Unknown radio station", { status: 404, headers });
    }

    const upstreamHeaders = new Headers();
    const range = request.headers.get("Range");
    const ifRange = request.headers.get("If-Range");
    if (range) upstreamHeaders.set("Range", range);
    if (ifRange) upstreamHeaders.set("If-Range", ifRange);
    upstreamHeaders.set("Icy-MetaData", "1");
    upstreamHeaders.set("User-Agent", "NOVA-RADIO/1.0");

    try {
      const upstream = await fetch(ORIGIN + encodeURIComponent(mount), {
        method: request.method,
        headers: upstreamHeaders,
        redirect: "follow",
        cf: { cacheTtl: 0, cacheEverything: false }
      });

      const responseHeaders = new Headers(headers);
      for (const name of [
        "Content-Type", "Content-Length", "Content-Range", "Accept-Ranges",
        "icy-metaint", "icy-name", "icy-description", "icy-genre", "icy-br"
      ]) {
        const value = upstream.headers.get(name);
        if (value) responseHeaders.set(name, value);
      }
      if (!responseHeaders.has("Content-Type")) {
        responseHeaders.set("Content-Type", "audio/mpeg");
      }

      if (!upstream.ok) {
        return new Response("Radio source returned " + upstream.status, {
          status: upstream.status,
          headers: responseHeaders
        });
      }

      // Pass the live response body through unchanged. Do not call arrayBuffer(),
      // blob() or text(): buffering would break an endless radio stream.
      return new Response(request.method === "HEAD" ? null : upstream.body, {
        status: upstream.status,
        statusText: upstream.statusText,
        headers: responseHeaders
      });
    } catch (error) {
      return new Response("Unable to reach the radio origin: " + (error?.message || "upstream error"), {
        status: 502,
        headers: { ...headers, "Content-Type": "text/plain; charset=utf-8" }
      });
    }
  }
};
