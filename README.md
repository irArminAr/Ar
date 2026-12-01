# Ar Music

A clean, responsive, account-free web radio site with 56 live stations.

## Website

- GitHub Pages: https://irarminar.github.io/Ar/
- Static hosting: the four website files can also be uploaded to a shared host such as InfinityFree.

## Features

- 56 Icecast MP3 stations; the existing station names and stream mounts are preserved.
- Persistent in-page audio player with play/pause, previous/next, volume and mute.
- Search by station name and genre.
- Seven music-style categories and a saved-stations view.
- Favorites stored locally in the listener's browser.
- Responsive layout for desktop, tablet and mobile.
- Small, reduced-motion-aware interface animations.
- No login, registration, database, advertising slots or user account.

## Stream bridge

The original Icecast streams use plain HTTP at `46.38.138.69:9000`, while the website is served over HTTPS. The site therefore uses the Railway HTTPS bridge:

`https://nova-radio-https-stream-bridge-production.up.railway.app`

The bridge forwards station mount points to the original Icecast server. It streams audio directly and does not save it.

## Deployment

Upload these four files directly into the website document root (for example, `htdocs`):

- `index.html`
- `radio.css`
- `radio.js`
- `radio-config.js`

Keep `index.html` at the document root rather than inside a nested folder. The audio bridge remains hosted separately on Railway; static shared hosting only serves the website files.

## Notes

- The Icecast server must be online and reachable through the Railway bridge for stations to play.
- The bridge is only a transport layer; it cannot create audio if an original source is unavailable.
- Favorites are saved in the current browser using local storage; no account or server-side database is used.
