# NOVA TUNE — GitHub Pages edition

A responsive MP3 community music site designed to run on GitHub Pages, with Supabase providing shared accounts, database, and private MP3 storage. No VPS is needed.

## What works

- Public **All Music** catalogue and shared public playback.
- Username + password registration and login (no user email field; the app maps usernames to an internal reserved `.invalid` address).
- **My Music** library and MP3-only uploads (50 MB max).
- Continuous queue playback, previous/next, shuffle, repeat-one/repeat-all, seek and volume.
- Public and private playlists; public playlists can be opened and played by anyone with their share link.
- Admin panel for publishing/unpublishing or deleting tracks, blocking/unblocking accounts, and reviewing reports.
- GitHub Actions deployment to GitHub Pages after every push to `main`.

## Important architecture

GitHub Pages is static hosting; it cannot run a Python server or host a shared database. The site uses Supabase (free tier where available) as a separate backend. The browser only receives the Supabase project URL and the public anon/publishable key. **Never place a Supabase `service_role` or secret key in this repository.** Database and Storage access is controlled by Row Level Security policies in `supabase.sql`.

## One-time setup

1. Create a Supabase project: https://supabase.com/dashboard. Keep the project region close to your audience if possible.
2. In **SQL Editor**, run the complete `supabase.sql` file from this repository.
3. In **Authentication → Providers → Email**, turn OFF email confirmations. This app provides username/password accounts without asking users for email; internally it uses a reserved address ending in `.invalid`, so email-based password recovery is not available. Users must remember their password.
4. Copy the project's **Project URL** and **anon/public key** (or publishable key) from Project Settings → API.
5. Edit `config.js` in this repository and put those two public values in `SUPABASE_URL` and `SUPABASE_ANON_KEY`. Commit the change. These two values are designed to be public; RLS protects the data. Never use a secret/service-role key.
6. Visit the site and create your own account. Then in Supabase SQL Editor run the admin grant query, replacing the username:

   ```sql
   update public.profiles set is_admin = true where username = 'YOUR_USERNAME';
   ```

7. In GitHub open **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions** once. The included workflow deploys on each push to `main`.

Your site URL will be `https://irArminAr.github.io/Ar/` (GitHub Pages is case-normalized in the URL). The deployment link appears in the repository's **Actions** tab after the first successful workflow.

## First-time user notes

- Usernames must be 3–24 characters: lowercase letters, numbers, and `_`.
- Passwords must be at least 8 characters.
- Uploads must be MP3, no larger than 50 MB. Only upload music you own or are allowed to share.
- Public tracks and public playlists can be played without an account. Uploading and managing playlists requires login.
- The first admin must be promoted once with the SQL query above. Do not expose admin rights from browser-side configuration.

## Files

- `index.html`, `styles.css`, `app.js`: frontend.
- `config.js`: public Supabase project connection (fill once).
- `supabase.sql`: database, RLS, and storage policies.
- `.github/workflows/pages.yml`: automatic GitHub Pages deployment.
