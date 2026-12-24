# PgLens Web

Marketing website for **PgLens**, a free, portable Windows PostgreSQL database inspector, built with **Next.js 16 (App Router)**, **Tailwind CSS v4**, and **Supabase Storage** for desktop executable downloads.

## Development

```sh
cp .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000`.

## Supabase Storage Setup (App Downloads)

1. Run [docs/supabase-setup.sql](./docs/supabase-setup.sql) in your Supabase **SQL Editor**.
   - Creates a private `releases` Storage bucket.
   - Creates `public.app_releases` with read-only public RLS.
   - Creates the server-only `increment_download_count` RPC.
2. Upload `PgLens.exe` to **Storage → `releases` → `windows/PgLens.exe`**.
3. Set these variables in `.env.local` (and in your hosting provider):
   - `NEXT_PUBLIC_SITE_URL` — your production domain (e.g. `https://pglens.example`)
   - `NEXT_PUBLIC_SUPABASE_URL` — your Supabase project URL
   - `SUPABASE_SERVICE_ROLE_KEY` — **server-only** key for signed download URLs & download counter (never add `NEXT_PUBLIC_` prefix)
   - `SUPABASE_STORAGE_BUCKET` — default `releases`
   - `SUPABASE_RELEASE_FILE_PATH` — fallback object path (`windows/PgLens.exe`) if `public.app_releases` has no rows yet
   - Optional: insert a row into `public.app_releases` with `version`, `file_size_bytes`, `sha256`, and `release_notes` to display them in the download dialog and structured data.
   - If you prefer a **public** bucket instead of a service role key, set `NEXT_PUBLIC_SUPABASE_ANON_KEY` instead of `SUPABASE_SERVICE_ROLE_KEY`.

Until Supabase credentials and an uploaded executable are configured, the download dialog gracefully shows the "coming soon" state.

## SEO & AI SEO Endpoints

| Route | Purpose |
| --- | --- |
| `/` | Server-rendered landing page with canonical metadata, OpenGraph/Twitter tags, and JSON-LD (`Organization`, `WebSite`, `SoftwareApplication`, `FAQPage`) |
| `/opengraph-image` | Dynamic 1200×630 social preview image |
| `/sitemap.xml` | Dynamic XML sitemap including `/`, `/llms.txt`, and `/llms-full.txt` |
| `/robots.txt` | Allows search & AI crawlers (`GPTBot`, `OAI-SearchBot`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`, etc.) while disallowing `/api/download` |
| `/llms.txt` | Concise `llmstxt.org`-style summary of PgLens |
| `/llms-full.txt` | Extended reference context for LLM answer engines |
| `/api/release` | Public JSON metadata for the latest Windows release |
| `/api/download` | Redirects (`302`) to a short-lived signed (or public) Supabase Storage download URL |

## Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Build the production app
- `npm run start` — Start the production server
- `npm run lint` — Run ESLint
- `npm run typecheck` — Generate Next.js route types and run TypeScript checks
- `npm run test` — Run unit tests with Vitest
