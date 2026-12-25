-- Run once in your Supabase SQL Editor to store PgLens improvement & customization suggestions.
-- RLS stays enabled with NO public SELECT/UPDATE/DELETE policies so submitted emails and
-- suggestions remain strictly private to the project owner in the Supabase Dashboard.

create table if not exists public.suggestions (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('improvement', 'customization', 'feature', 'bug')),
  message text not null check (char_length(message) between 10 and 2000),
  name text check (name is null or char_length(name) <= 80),
  email text check (email is null or char_length(email) <= 160),
  platform text check (platform is null or platform in ('windows', 'macos', 'linux')),
  app_version text check (app_version is null or char_length(app_version) <= 32),
  status text not null default 'new' check (status in ('new', 'reviewing', 'planned', 'done')),
  created_at timestamptz not null default now()
);

alter table public.suggestions enable row level security;

-- Lock down reads/updates/deletes from anon/authenticated clients completely.
revoke all on table public.suggestions from anon, authenticated;

-- Allow only server-side service_role (or explicit insert-only if needed) to store new suggestions.
grant insert on table public.suggestions to service_role;
grant select, update, delete on table public.suggestions to service_role;
