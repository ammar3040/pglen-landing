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

-- 5) Automatic latest-version detection:
--    The landing page automatically picks the highest semantic version (then newest created_at)
--    for EACH platform (`windows`, `macos`, `linux`) independently and lists every build in the
--    Versions tab history — even if you forget to flip `is_latest` on older rows.
--
--    You can publish a new release in EITHER of two ways (no frontend redeploy needed):
--    (A) Upload a versioned file directly into Storage (e.g. `windows/PgLens-1.0.2-win-x64-portable.exe`,
--        `macos/PgLens-1.0.2-mac-universal.dmg`, or `linux/PgLens-1.0.2-linux-x64.AppImage`).
--        The site auto-scans each OS folder and parses the version from the filename.
--    (B) Recommended: upload the file AND insert metadata into `public.app_releases` (example below)
--        so release notes, exact SHA-256, and download counts appear in the Versions tab:
-- update public.app_releases set is_latest = false where platform = 'windows' and is_latest = true;
-- insert into public.app_releases (version, platform, file_path, file_name, file_size_bytes, sha256, release_notes, is_latest)
-- values (
--   '1.0.2',
--   'windows',
--   'windows/PgLens-1.0.2-win-x64-portable.exe',
--   'PgLens-1.0.2-win-x64-portable.exe',
--   112657946,
--   'd68a47d0482915a5caba493a29a672dba3df24937b051efe252c4ef1970ea2f8',
--   'New v2 logo, redesigned dark/light interface, connection onboarding, and sidebar fixes.',
--   true
-- );
