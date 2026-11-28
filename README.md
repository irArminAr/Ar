# NOVA TUNE — GitHub Pages + Supabase

NOVA TUNE is a shared, public MP3 library. GitHub Pages hosts the website and Supabase provides the shared database and MP3 storage. There is no visible user registration or login form.

## Features

- Everyone can browse all published MP3s and public playlists.
- Visitors can create public folders and nested subfolders (up to three levels).
- Visitors can upload multiple MP3 files into folders they created.
- Uploaded tracks appear in All Music and inside their selected folder.
- Everyone can create public playlists, add public tracks, and share playlist links.
- A background anonymous Supabase session gives each browser an owner identity without a sign-up screen.
- Folder, track, and playlist edit/delete access is restricted to the browser identity that created the item.
- The player has shuffle, repeat, queue and an Auto-next ON/OFF switch. OFF stops after the current song; ON continues through the current list or playlist.

## One-time setup

1. Create a Supabase project at https://supabase.com.
2. In Supabase Dashboard > SQL Editor, run the complete supabase.sql file from this repository.
3. In Authentication > Providers, enable Anonymous Sign-Ins.
4. In Authentication > URL Configuration, set the site URL to https://irarminar.github.io/Ar/ and add it to allowed redirect URLs.
5. Copy the Project URL and the public anon/publishable key from Supabase Project Settings > API.
6. Put those two values into config.js as SUPABASE_URL and SUPABASE_ANON_KEY.
7. Commit the updated config.js to main. GitHub Actions will publish the site.

Only the public anon/publishable key belongs in config.js. Never add the service_role key, secret key, database password or other server secret to the repository.

## Anonymous visitor ownership

There is no visible registration or login. On first visit, Supabase creates an anonymous user session in the browser. The anonymous user ID is used to manage that browser's own folders, uploaded tracks and playlists. If someone clears browser data or changes devices, their anonymous identity may be lost; there is no password-based recovery in this no-registration setup.

## Upload safeguards

- MP3 extension, media type and a basic MP3 header are checked in the browser.
- Supabase Storage enforces MP3 MIME types and a 50 MB per-file limit.
- Storage policies require uploads to be placed inside a folder owned by the current anonymous identity.
- A database-backed Storage policy limits each anonymous identity to 25 uploads per 24 hours.
- Public reads are intentional: audio and playlist links are available to everyone.

Public, account-free uploads can still attract spam or copyright-infringing uploads. Share the site with people you trust, keep the quota in place, and add CAPTCHA/abuse protection before promoting it widely. Upload only audio you own or have permission to publish.

## GitHub Pages

The GitHub Actions workflow publishes index.html, styles.css, folders.css, config.js, app.js and the compressed app bundle from the repository root. The app bundle is gzip-compressed and loaded by app.js in the browser.

Website URL: https://irarminar.github.io/Ar/