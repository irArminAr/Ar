-- NOVA TUNE: public, account-free community music library for GitHub Pages.
-- Run the whole script in Supabase Dashboard > SQL Editor.
-- Then enable Authentication > Providers > Anonymous Sign-Ins.
-- Never put the service_role/secret key in browser code.

create extension if not exists pgcrypto;

-- Visitors receive an invisible anonymous Supabase session (no visible signup/login).
create table if not exists public.music_folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  parent_id uuid references public.music_folders(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  created_at timestamptz not null default now()
);
create unique index if not exists music_folders_unique_name_per_parent
  on public.music_folders (user_id, coalesce(parent_id, '00000000-0000-0000-0000-000000000000'::uuid), lower(name));
create index if not exists music_folders_parent_created_idx on public.music_folders(parent_id, created_at desc);

create table if not exists public.tracks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  folder_id uuid references public.music_folders(id) on delete set null,
  uploader_name text not null default 'Community',
  title text not null check (char_length(title) between 1 and 100),
  artist text not null default 'Unknown artist' check (char_length(artist) <= 100),
  description text not null default '' check (char_length(description) <= 500),
  storage_path text not null unique,
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  is_published boolean not null default true,
  play_count bigint not null default 0,
  created_at timestamptz not null default now()
);
alter table public.tracks add column if not exists folder_id uuid references public.music_folders(id) on delete set null;
create index if not exists tracks_published_created_idx on public.tracks(is_published, created_at desc);
create index if not exists tracks_user_created_idx on public.tracks(user_id, created_at desc);
create index if not exists tracks_folder_created_idx on public.tracks(folder_id, created_at desc);

create table if not exists public.playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  description text not null default '' check (char_length(description) <= 300),
  is_public boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.playlists alter column is_public set default true;

create table if not exists public.playlist_tracks (
  playlist_id uuid not null references public.playlists(id) on delete cascade,
  track_id uuid not null references public.tracks(id) on delete cascade,
  position bigint not null default 0,
  added_at timestamptz not null default now(),
  primary key (playlist_id, track_id)
);
alter table public.playlist_tracks alter column position type bigint using position::bigint;
create index if not exists playlist_tracks_position_idx on public.playlist_tracks(playlist_id, position);

-- Subfolders must belong to the same owner as their parent and may be nested at most three levels.
create or replace function public.novatune_validate_folder_parent()
returns trigger language plpgsql set search_path = public
as $$
declare parent_owner uuid; parent_depth integer;
begin
  if new.parent_id is null then return new; end if;
  select f.user_id into parent_owner from public.music_folders f where f.id = new.parent_id;
  if parent_owner is null or parent_owner <> new.user_id then
    raise exception 'A subfolder must be inside one of your own folders.';
  end if;
  with recursive ancestors(id, parent_id, depth) as (
    select f.id, f.parent_id, 1 from public.music_folders f where f.id = new.parent_id
    union all
    select f.id, f.parent_id, a.depth + 1
    from public.music_folders f join ancestors a on f.id = a.parent_id
  )
  select coalesce(max(depth), 0) into parent_depth from ancestors;
  if parent_depth >= 3 then raise exception 'Folders can be nested up to three levels.'; end if;
  return new;
end;
$$;
drop trigger if exists novatune_folder_parent_guard on public.music_folders;
create trigger novatune_folder_parent_guard
  before insert or update of parent_id, user_id on public.music_folders
  for each row execute function public.novatune_validate_folder_parent();

-- Limit each anonymous browser identity to 25 stored MP3 files per 24 hours.
create or replace function public.novatune_can_upload_mp3()
returns boolean language sql stable security definer set search_path = ''
as $$
  select auth.uid() is not null and (
    select count(*) < 25
    from storage.objects o
    where o.bucket_id = 'tracks'
      and o.owner_id::text = auth.uid()::text
      and o.created_at > now() - interval '24 hours'
  );
$$;
revoke all on function public.novatune_can_upload_mp3() from public;
grant execute on function public.novatune_can_upload_mp3() to authenticated;

alter table public.music_folders enable row level security;
alter table public.tracks enable row level security;
alter table public.playlists enable row level security;
alter table public.playlist_tracks enable row level security;

-- Remove the earlier visible-account policies.
drop policy if exists "music folders public read" on public.music_folders;
drop policy if exists "music folders owner insert" on public.music_folders;
drop policy if exists "music folders owner update" on public.music_folders;
drop policy if exists "music folders owner delete" on public.music_folders;
create policy "music folders public read" on public.music_folders
  for select to anon, authenticated using (true);
create policy "music folders owner insert" on public.music_folders
  for insert to authenticated with check (user_id = auth.uid());
create policy "music folders owner update" on public.music_folders
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "music folders owner delete" on public.music_folders
  for delete to authenticated using (user_id = auth.uid());

drop policy if exists "tracks read public owner admin" on public.tracks;
drop policy if exists "tracks insert active owner" on public.tracks;
drop policy if exists "tracks update owner or admin" on public.tracks;
drop policy if exists "tracks delete owner or admin" on public.tracks;
drop policy if exists "tracks community read" on public.tracks;
drop policy if exists "tracks upload into own folder" on public.tracks;
drop policy if exists "tracks owner delete" on public.tracks;
create policy "tracks community read" on public.tracks
  for select to anon, authenticated using (is_published = true);
create policy "tracks upload into own folder" on public.tracks
  for insert to authenticated with check (
    user_id = auth.uid() and is_published = true
    and exists (select 1 from public.music_folders f where f.id = folder_id and f.user_id = auth.uid())
  );
create policy "tracks owner delete" on public.tracks
  for delete to authenticated using (user_id = auth.uid());

drop policy if exists "playlists read public owner admin" on public.playlists;
drop policy if exists "playlists insert active owner" on public.playlists;
drop policy if exists "playlists update owner admin" on public.playlists;
drop policy if exists "playlists delete owner admin" on public.playlists;
drop policy if exists "playlists community read" on public.playlists;
drop policy if exists "playlists owner insert" on public.playlists;
drop policy if exists "playlists owner update" on public.playlists;
drop policy if exists "playlists owner delete" on public.playlists;
create policy "playlists community read" on public.playlists
  for select to anon, authenticated using (is_public = true);
create policy "playlists owner insert" on public.playlists
  for insert to authenticated with check (user_id = auth.uid() and is_public = true);
create policy "playlists owner update" on public.playlists
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid() and is_public = true);
create policy "playlists owner delete" on public.playlists
  for delete to authenticated using (user_id = auth.uid());

drop policy if exists "playlist tracks read visible playlist" on public.playlist_tracks;
drop policy if exists "playlist tracks insert playlist owner" on public.playlist_tracks;
drop policy if exists "playlist tracks delete playlist owner" on public.playlist_tracks;
drop policy if exists "playlist tracks public read" on public.playlist_tracks;
drop policy if exists "playlist tracks owner add" on public.playlist_tracks;
drop policy if exists "playlist tracks owner remove" on public.playlist_tracks;
create policy "playlist tracks public read" on public.playlist_tracks
  for select to anon, authenticated using (
    exists (select 1 from public.playlists p where p.id = playlist_id and p.is_public = true)
  );
create policy "playlist tracks owner add" on public.playlist_tracks
  for insert to authenticated with check (
    exists (select 1 from public.playlists p where p.id = playlist_id and p.user_id = auth.uid() and p.is_public = true)
    and exists (select 1 from public.tracks t where t.id = track_id and t.is_published = true)
  );
create policy "playlist tracks owner remove" on public.playlist_tracks
  for delete to authenticated using (
    exists (select 1 from public.playlists p where p.id = playlist_id and p.user_id = auth.uid())
  );

-- Public reads are intentional. Writes and deletes remain owner-scoped.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tracks', 'tracks', true, 52428800, array['audio/mpeg','audio/mp3'])
on conflict (id) do update set public = true, file_size_limit = 52428800,
  allowed_mime_types = array['audio/mpeg','audio/mp3'];

drop policy if exists "track files upload own folder" on storage.objects;
drop policy if exists "track files read published or own" on storage.objects;
drop policy if exists "track files delete own or admin" on storage.objects;
drop policy if exists "public mp3 files read" on storage.objects;
drop policy if exists "visitors upload only into own folders" on storage.objects;
drop policy if exists "visitors delete only own mp3 files" on storage.objects;
create policy "public mp3 files read" on storage.objects
  for select to anon, authenticated using (bucket_id = 'tracks');
create policy "visitors upload only into own folders" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'tracks'
    and (storage.foldername(name))[1] = auth.uid()::text
    and lower(storage.extension(name)) = 'mp3'
    and exists (
      select 1 from public.music_folders f
      where f.id::text = (storage.foldername(name))[2] and f.user_id = auth.uid()
    )
    and public.novatune_can_upload_mp3()
  );
create policy "visitors delete only own mp3 files" on storage.objects
  for delete to authenticated using (
    bucket_id = 'tracks' and (storage.foldername(name))[1] = auth.uid()::text
  );

grant usage on schema public to anon, authenticated;
grant select on public.music_folders, public.tracks, public.playlists, public.playlist_tracks to anon, authenticated;
grant insert, update, delete on public.music_folders to authenticated;
grant insert, delete on public.tracks to authenticated;
grant insert, update, delete on public.playlists to authenticated;
grant insert, delete on public.playlist_tracks to authenticated;

-- Supabase Dashboard setup:
-- 1) Authentication > Providers > Anonymous Sign-Ins: ENABLE.
-- 2) Authentication > URL Configuration: set https://irarminar.github.io/Ar/ as Site URL.
-- 3) Add the Project URL and public anon/publishable key to config.js.
-- 4) Do not expose service_role/secret keys. Add CAPTCHA/abuse protection before public promotion.