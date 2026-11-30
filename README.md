# NOVA RADIO

A free, account-free web radio player featuring 57 Icecast radio stations. Visitors can browse, search, filter by genre, save favorites in their own browser, and play a station with one click.

## Website

- **NOVA RADIO:** https://irarminar.github.io/Ar/
- **Previous NOVA TUNE shared music library:** https://irarminar.github.io/Ar/novatune/

## Features

- 57 radio stations with direct Icecast MP3 stream URLs.
- Responsive layout for desktop, tablet and mobile.
- Search by station name or genre.
- Genre filters for Persian, Rap & Hip-Hop, World, Chill & Mix, Classics and Regional.
- Local favorites (saved only in the visitor's browser; no account or registration).
- Persistent player controls: play/pause, previous/next station, volume and copy stream URL.
- No registration, login or database required for NOVA RADIO.

## Stream server note

The supplied Icecast stream URLs use plain HTTP at `46.38.138.69:9000`. GitHub Pages serves this site over HTTPS. Browsers may block or upgrade insecure HTTP audio requests on an HTTPS page. For reliable playback in all browsers, the Icecast server must also provide HTTPS, or an HTTPS reverse proxy must be configured in front of it. The site reports stream errors instead of pretending a station is playing.

## Deployment

A GitHub Actions workflow publishes the radio player at the repository root and preserves the previous NOVA TUNE application under `/novatune/`. Every push to `main` triggers deployment.

NOVA RADIO is a static site: there is no user registration, login, database or server-side account system.
