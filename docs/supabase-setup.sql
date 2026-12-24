-- Run this script in the Supabase SQL Editor to set up release storage and metadata for PgLens.
-- Note: Keep your uploaded executable inside the private `releases` bucket (e.g. `windows/PgLens.exe`,
-- `macos/PgLens.dmg`, or `linux/PgLens.AppImage`)
-- and configure SUPABASE_SERVICE_ROLE_KEY on the Next.js server so /api/download signs short-lived URLs.

-- 1) Create the private Storage bucket (safe to re-run).
insert into storage.buckets (id, name, public)
values ('releases', 'releases', false)
on conflict (id) do nothing;

-- 2) Create the releases metadata table.
create table if not exists public.app_releases (
  id uuid primary key default gen_random_uuid(),
  version text not null,
  platform text not null default 'windows' check (platform in ('windows', 'macos', 'linux')),
  file_path text not null,
  file_name text not null default 'PgLens.exe',
  file_size_bytes bigint,
  sha256 text,
  release_notes text,
  is_latest boolean not null default false,
  download_count bigint not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists app_releases_latest_idx
  on public.app_releases (platform, is_latest, created_at desc);

-- 3) Enable Row Level Security: public read-only access to release metadata.
alter table public.app_releases enable row level security;

drop policy if exists "Public can read published releases" on public.app_releases;
create policy "Public can read published releases"
  on public.app_releases
  for select
  to anon, authenticated
  using (true);

-- 4) Atomic download counter RPC (invoked server-side by /api/download with service role key).
create or replace function public.increment_download_count(release_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.app_releases
  set download_count = download_count + 1
  where id = release_id;
$$;

revoke all on function public.increment_download_count(uuid) from public, anon, authenticated;
grant execute on function public.increment_download_count(uuid) to service_role;

-- 5) Example: after uploading `windows/PgLens.exe` into the `releases` bucket, register it:
-- update public.app_releases set is_latest = false where platform = 'windows' and is_latest = true;
-- insert into public.app_releases (version, platform, file_path, file_name, file_size_bytes, sha256, release_notes, is_latest)
-- values (
--   '1.0.0',
--   'windows',
--   'windows/PgLens.exe',
--   'PgLens.exe',
--   null,
--   null,
--   'Initial public Windows portable release.',
--   true
-- );
