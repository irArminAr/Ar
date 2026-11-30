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

## HTTPS stream bridge — deployed

The original Icecast streams use plain HTTP at `46.38.138.69:9000`, while GitHub Pages is HTTPS. The site uses a Railway HTTPS bridge:

`https://nova-radio-https-stream-bridge-production.up.railway.app`

The bridge forwards only the 57 known mount points to the original Icecast server. It streams audio directly without buffering or saving it.

The bridge explicitly requests `Icy-MetaData: 0` from Icecast. This prevents ICY metadata blocks from being interleaved into the MP3 bytes delivered to the browser's native HTML audio player.

### Health checks

- `/health` — confirms the HTTPS bridge is online.
- `/__check/SubMusic.mp3` — checks that the origin returns audio bytes for Sub Music.
- `/__check/Welcome.mp3` — checks the Welcome stream.
- `/__check/RadioJavan.mp3` — checks Radio Javan.

GitHub Actions checks the bridge and the actual proxied audio response before publishing the site. It verifies the HTTP status, audio content type, CORS header, and that actual stream bytes can be read.

## Deployment

- The bridge runs as a Railway Bun HTTP service.
- The static radio page is deployed through GitHub Pages.
- `radio-config.js` contains the public HTTPS bridge address and is copied into the published Pages artifact.
- The former Cloudflare Worker files under `cloudflare/` are retained as an unused alternative; Cloudflare setup is not required for the current site.

## Notes

- The Icecast service itself must be running and reachable from the Railway bridge for any station to play.
- The bridge is only a transport layer; if the original audio source is down, it cannot create audio.
- Upload only audio you own or have permission to publish.
