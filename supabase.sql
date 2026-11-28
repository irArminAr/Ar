-- NOVA TUNE database setup for Supabase.
-- Run the whole file once in Supabase Dashboard > SQL Editor.
-- Use only the project's public/anon key in config.js. NEVER use service_role here.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,24}$'),
  display_name text not null default 'Music fan',
  is_admin boolean not null default false,
  is_blocked boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.tracks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  uploader_name text not null,
  title text not null check (char_length(title) between 1 and 100),
  artist text not null default 'Unknown artist' check (char_length(artist) <= 100),
  description text not null default '' check (char_length(description) <= 500),
  storage_path text not null unique,
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  is_published boolean not null default true,
  play_count bigint not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  description text not null default '' check (char_length(description) <= 300),
  is_public boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.playlist_tracks (
  playlist_id uuid not null references public.playlists(id) on delete cascade,
  track_id uuid not null references public.tracks(id) on delete cascade,
  position integer not null default 0,
  added_at timestamptz not null default now(),
  primary key (playlist_id, track_id)
);

create table if not exists public.track_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  track_id uuid not null references public.tracks(id) on delete cascade,
  reason text not null check (char_length(reason) between 3 and 500),
  status text not null default 'open' check (status in ('open','reviewed','dismissed')),
  created_at timestamptz not null default now()
);

create index if not exists tracks_published_created_idx on public.tracks (is_published, created_at desc);
create index if not exists tracks_user_created_idx on public.tracks (user_id, created_at desc);
create index if not exists playlist_tracks_position_idx on public.playlist_tracks (playlist_id, position);

create or replace function public.is_novatune_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.user_id = auth.uid() and p.is_admin = true and p.is_blocked = false
  );
$$;

create or replace function public.is_novatune_user_active()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.user_id = auth.uid() and p.is_blocked = false
  );
$$;

create or replace function public.novatune_new_profile()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  raw_username text;
  raw_display text;
begin
  raw_username := lower(coalesce(new.raw_user_meta_data->>'username', split_part(coalesce(new.email, ''), '@', 1)));
  raw_display := coalesce(nullif(new.raw_user_meta_data->>'display_name',''), raw_username);
  if raw_username !~ '^[a-z0-9_]{3,24}$' then
    raw_username := 'user_' || substr(replace(new.id::text, '-', ''), 1, 16);
  end if;
  insert into public.profiles(user_id, username, display_name)
  values (new.id, raw_username, raw_display)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists novatune_auth_user_created on auth.users;
create trigger novatune_auth_user_created
  after insert on auth.users
  for each row execute procedure public.novatune_new_profile();

alter table public.profiles enable row level security;
alter table public.tracks enable row level security;
alter table public.playlists enable row level security;
alter table public.playlist_tracks enable row level security;
alter table public.track_reports enable row level security;

-- Profiles: users can read their own profile; admins can manage all profiles.
drop policy if exists "profiles read self or admin" on public.profiles;
create policy "profiles read self or admin" on public.profiles
  for select using (user_id = auth.uid() or public.is_novatune_admin());
drop policy if exists "profiles update admin only" on public.profiles;
create policy "profiles update admin only" on public.profiles
  for update using (public.is_novatune_admin()) with check (public.is_novatune_admin());

-- Tracks: published tracks are public; owners see their own pending tracks; admins moderate all.
drop policy if exists "tracks read public owner admin" on public.tracks;
create policy "tracks read public owner admin" on public.tracks
  for select using (is_published = true or user_id = auth.uid() or public.is_novatune_admin());
drop policy if exists "tracks insert active owner" on public.tracks;
create policy "tracks insert active owner" on public.tracks
  for insert to authenticated
  with check (user_id = auth.uid() and public.is_novatune_user_active());
drop policy if exists "tracks update owner or admin" on public.tracks;
create policy "tracks update owner or admin" on public.tracks
  for update to authenticated
  using (user_id = auth.uid() or public.is_novatune_admin())
  with check (user_id = auth.uid() or public.is_novatune_admin());
drop policy if exists "tracks delete owner or admin" on public.tracks;
create policy "tracks delete owner or admin" on public.tracks
  for delete to authenticated
  using (user_id = auth.uid() or public.is_novatune_admin());

-- Playlists: public playlists are readable by everyone; private ones only by their owner/admin.
drop policy if exists "playlists read public owner admin" on public.playlists;
create policy "playlists read public owner admin" on public.playlists
  for select using (is_public = true or user_id = auth.uid() or public.is_novatune_admin());
drop policy if exists "playlists insert active owner" on public.playlists;
create policy "playlists insert active owner" on public.playlists
  for insert to authenticated
  with check (user_id = auth.uid() and public.is_novatune_user_active());
drop policy if exists "playlists update owner admin" on public.playlists;
create policy "playlists update owner admin" on public.playlists
  for update to authenticated
  using (user_id = auth.uid() or public.is_novatune_admin())
  with check (user_id = auth.uid() or public.is_novatune_admin());
drop policy if exists "playlists delete owner admin" on public.playlists;
create policy "playlists delete owner admin" on public.playlists
  for delete to authenticated
  using (user_id = auth.uid() or public.is_novatune_admin());

-- Playlist entries can be read if the playlist itself is public or belongs to the viewer.
drop policy if exists "playlist tracks read visible playlist" on public.playlist_tracks;
create policy "playlist tracks read visible playlist" on public.playlist_tracks
  for select using (
    exists (select 1 from public.playlists p where p.id = playlist_id and (p.is_public or p.user_id = auth.uid() or public.is_novatune_admin()))
  );
drop policy if exists "playlist tracks insert playlist owner" on public.playlist_tracks;
create policy "playlist tracks insert playlist owner" on public.playlist_tracks
  for insert to authenticated
  with check (exists (select 1 from public.playlists p where p.id = playlist_id and p.user_id = auth.uid() and public.is_novatune_user_active()));
drop policy if exists "playlist tracks delete playlist owner" on public.playlist_tracks;
create policy "playlist tracks delete playlist owner" on public.playlist_tracks
  for delete to authenticated
  using (exists (select 1 from public.playlists p where p.id = playlist_id and (p.user_id = auth.uid() or public.is_novatune_admin())));

-- Reports: signed-in users report tracks; admins review reports.
drop policy if exists "reports create own" on public.track_reports;
create policy "reports create own" on public.track_reports
  for insert to authenticated with check (reporter_id = auth.uid() and public.is_novatune_user_active());
drop policy if exists "reports read owner admin" on public.track_reports;
create policy "reports read owner admin" on public.track_reports
  for select to authenticated using (reporter_id = auth.uid() or public.is_novatune_admin());
drop policy if exists "reports update admin" on public.track_reports;
create policy "reports update admin" on public.track_reports
  for update to authenticated using (public.is_novatune_admin()) with check (public.is_novatune_admin());

-- Private MP3 bucket. Signed URLs are created by the player after RLS checks.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tracks', 'tracks', false, 52428800, array['audio/mpeg','audio/mp3'])
on conflict (id) do update set public = false, file_size_limit = 52428800, allowed_mime_types = array['audio/mpeg','audio/mp3'];

drop policy if exists "track files upload own folder" on storage.objects;
create policy "track files upload own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'tracks'
    and (storage.foldername(name))[1] = auth.uid()::text
    and lower(storage.extension(name)) = 'mp3'
    and public.is_novatune_user_active()
  );
drop policy if exists "track files read published or own" on storage.objects;
create policy "track files read published or own" on storage.objects
  for select using (
    bucket_id = 'tracks' and (
      exists (select 1 from public.tracks t where t.storage_path = name and t.is_published = true)
      or exists (select 1 from public.tracks t where t.storage_path = name and t.user_id = auth.uid())
      or public.is_novatune_admin()
    )
  );
drop policy if exists "track files delete own or admin" on storage.objects;
create policy "track files delete own or admin" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'tracks' and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_novatune_admin()
    )
  );

-- Grants for the browser SDK. RLS remains the access-control boundary.
grant usage on schema public to anon, authenticated;
grant select on public.tracks, public.playlists, public.playlist_tracks to anon, authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant insert, update, delete on public.tracks to authenticated;
grant insert, update, delete on public.playlists to authenticated;
grant insert, delete on public.playlist_tracks to authenticated;
grant select, insert, update on public.track_reports to authenticated;

-- After you create your own account through NOVA TUNE, grant it admin access:
-- update public.profiles set is_admin = true where username = 'YOUR_USERNAME';
