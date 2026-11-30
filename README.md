# Ar Music

A responsive, account-free web radio experience featuring 57 live stations.

## Website

- GitHub Pages: https://irarminar.github.io/Ar/
- Static hosting: the four website files can also be uploaded to a shared host such as InfinityFree.

## What is included

- 57 Icecast MP3 stations with the existing stream mounts preserved.
- Persistent in-page audio player, previous/next, volume, mute and copy-stream controls.
- Search, six genre filters, quick picks and saved stations.
- Responsive layout for desktop, tablet and mobile.
- Animated live-signal artwork, equalizer movement and gentle scroll reveals.
- Three manually managed advertising formats: homepage billboard, in-feed feature and partner spotlight.
- No login, registration, database or user account.

## Stream bridge

The original Icecast streams use plain HTTP at \`46.38.138.69:9000\`, while the website is served over HTTPS. The site therefore uses the Railway HTTPS bridge:

\`https://nova-radio-https-stream-bridge-production.up.railway.app\`

The bridge forwards the known station mount points to the original Icecast server. It streams audio directly and does not save it.

## Advertising placements

The site includes a visible homepage billboard and an in-feed sponsor card. Their copy, image and destination can be edited in \`radio-config.js\` under \`window.AR_MUSIC_ADS\`.

- \`billboard.image\`: direct HTTPS image URL (leave empty for the built-in artwork).
- \`billboard.href\`: advertiser landing page.
- \`billboard.title\`, \`description\`, \`label\`, \`button\`: banner copy.
- \`inFeed\`: the matching fields for the station-list placement.
- Set \`enabled: false\` to hide either placement.

The advertising areas are manual placements. No external ad network, tracking script, payment system or campaign-management backend is connected.

## Deployment

Upload these files directly into the website document root (for example, \`htdocs\`):

- \`index.html\`
- \`radio.css\`
- \`radio.js\`
- \`radio-config.js\`

Keep \`index.html\` at the document root rather than inside a nested folder. The audio bridge remains hosted separately on Railway; static shared hosting only serves the website files.

## Notes

- The Icecast server must be online and reachable through the Railway bridge for stations to play.
- The bridge is only a transport layer; it cannot create audio if an original source is unavailable.
- Only publish audio and advertising material you own or have permission to use.
