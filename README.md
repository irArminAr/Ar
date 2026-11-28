# NOVA TUNE

A self-hosted MP3 music sharing platform built with Flask.

## Get the source

This repository contains the installer, Persian setup guide, safe environment template, and the complete application bundle at `NovaTune/source-code.tar.xz`.

## Install on your Ubuntu 22.04 VPS

```bash
git clone https://github.com/irArminAr/Ar.git
cd Ar/NovaTune
sudo bash install.sh
```

The installer verifies the source archive, extracts the application, installs Python dependencies, configures Gunicorn + systemd + Nginx, and asks for the first admin email and username. It generates an admin password and prints it once at the end. Save it securely.

For the Persian step-by-step guide, read [NovaTune/README-FA.txt](NovaTune/README-FA.txt).

## Main features

- Public All Music catalogue and public playback of published MP3 tracks.
- User registration, login, and individual My Music area.
- MP3-only uploads (50 MB default limit).
- Automatic next-track playback and queue endpoints for All Music, My Music, and playlists.
- User-created public/private playlists; public playlists can be shared and played without signing in.
- Admin panel for track moderation, user activation/blocking, and reports.
- SQLite database and uploaded audio stored on the VPS, not in GitHub.

## Important deployment notes

- GitHub hosts the source code only. The live music service, database, and uploaded MP3 files run on your VPS.
- Configure a domain and HTTPS before allowing public sign-in. Do not collect real passwords over plain HTTP.
- Never commit `.env`, the SQLite database, uploaded MP3s, or runtime data. The `.gitignore` file excludes these.
- Upload only tracks you own or have permission to publish.
