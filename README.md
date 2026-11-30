# NOVA RADIO

A free, account-free web radio player featuring 57 stations. The player stays on the page and plays through its persistent HTML audio player; it does not navigate visitors to the raw MP3 URL.

## Website

- NOVA RADIO: https://irarminar.github.io/Ar/
- Previous NOVA TUNE library: https://irarminar.github.io/Ar/novatune/

## Features

- 57 Icecast MP3 stations.
- Inline persistent audio player; choosing a station changes the player's source without navigating away.
- Search, genre filters, local favorites, previous/next, volume and copy stream URL.
- No login, registration, database or user account.

## Important: HTTPS stream bridge

The original Icecast streams use plain HTTP at `46.38.138.69:9000`, while GitHub Pages is HTTPS. Modern Chrome upgrades HTTP audio requests from secure pages to HTTPS; if the origin does not serve HTTPS, playback fails. See the MDN mixed-content guidance: https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Mixed_content

A Cloudflare Worker is included at `cloudflare/radio-worker.js`. It provides an HTTPS URL and forwards only the 57 known mount points to the Icecast origin. It streams the response body directly without buffering it.

### One-time Worker setup

1. Open Cloudflare Dashboard > Workers & Pages and create a Worker.
2. Open the Worker editor and replace its starter code with the full contents of `cloudflare/radio-worker.js`.
3. In Worker Settings > Runtime, add the compatibility flag `allow_custom_ports`. The origin is a public Icecast server on port 9000, not a standard web port.
4. Deploy the Worker. Copy its public HTTPS URL, for example `https://nova-radio-stream.<your-account>.workers.dev`.
5. Open `radio-config.js` in this repository and set `STREAM_PROXY_BASE` to that URL (without a trailing slash).
6. Commit the change. GitHub Pages redeploys the site.

After this one-time setup, clicking a station plays it in the bottom player and the page remains open.

The Worker does not store or record audio. It forwards the live stream. Cloudflare documents streaming response bodies and unlimited HTTP-triggered request duration while a client remains connected:
https://developers.cloudflare.com/workers/runtime-apis/streams/
https://developers.cloudflare.com/workers/platform/limits/

## Notes

- The Icecast service itself must be running and reachable from Cloudflare for any station to play.
- The Worker is an HTTPS bridge, not an audio source; if the Icecast origin is down, it cannot create audio.
- Upload only audio you own or have permission to publish.
