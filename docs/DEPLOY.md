# Deploying ThemeVault (Vercel + Supabase)

Local development is unchanged: `DB_CLIENT=mysql` (XAMPP / MariaDB) and `STORAGE_DRIVER=local`
(ZIPs in `private/themes`, images in `storage/media/themes`). Production on Vercel uses Supabase
for both the database (Postgres) and file storage, because Vercel functions have no persistent disk.

Never commit real values. Put them in `.env.local` (git-ignored) or in Vercel → Project → Settings →
Environment Variables (mark secrets **Sensitive**).

## 1. Environment variables (names only)

| Name | Where | Value / notes |
| --- | --- | --- |
| `DB_CLIENT` | Vercel | `postgres` |
| `DATABASE_URL` | Vercel (sensitive) | Supabase **Transaction pooler** URL: `postgresql://postgres.<ref>:<url-encoded-password>@aws-0-<region>.pooler.supabase.com:6543/postgres` (Dashboard → Connect → Transaction pooler). The direct `db.<ref>.supabase.co` host is IPv6-only and not suitable for Vercel. |
| `DATABASE_SSL` | optional | `require` (default), `verify` (+ `DATABASE_CA_CERT`), or `disable` (local only) |
| `DB_POOL_SIZE` | optional | Postgres default `3` per function instance |
| `STORAGE_DRIVER` | Vercel | `supabase` |
| `SUPABASE_URL` | Vercel | `https://<ref>.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Vercel (sensitive) | Server-side secret key (`sb_secret_…` or legacy `service_role`). Server only — never `NEXT_PUBLIC_`. |
| `SUPABASE_ARCHIVE_BUCKET` | optional | default `theme-archives` |
| `SUPABASE_MEDIA_BUCKET` | optional | default `theme-media` |
| `NEXT_PUBLIC_SITE_URL` | Vercel | Public site URL (canonical links, sitemap) |
| `MAX_ARCHIVE_MB` | Vercel | `50` on the Supabase Free plan (global per-file upload limit) |
| `MAX_IMAGE_MB` | Vercel | `4` (Vercel request bodies are limited to 4.5 MB) |
| `DOWNLOAD_IP_HASH_SECRET` | Vercel (sensitive) | Long random string (rate-limit hashing) |
| `DOWNLOAD_TOKEN_TTL_SECONDS`, `DOWNLOAD_RATE_*`, `ADS_*` | optional | See `.env.example` |
| `ADMIN_COOKIE_SECURE` | optional | Leave unset on Vercel (defaults to secure in production) |

## 2. Supabase Storage buckets

| Bucket | Visibility | Contents |
| --- | --- | --- |
| `theme-archives` | **private** | Theme ZIPs (`<uuid>.zip`, uploads land in `pending/` first). File size limit = project limit (50 MB on Free). MIME: `application/zip`, `application/x-zip-compressed`, `application/octet-stream`. |
| `theme-media` | public | Thumbnails / screenshots (`<uuid>.webp`). MIME: `image/webp`, `image/png`, `image/jpeg`. |

How files flow:

- **ZIP upload (admin):** the browser asks `POST /api/admin/themes/:id/archive/direct {action:"start"}`
  for a signed upload URL, PUTs the ZIP straight into `theme-archives/pending/…` (bypassing Vercel's
  4.5 MB body limit), then calls `{action:"complete"}`. The server streams the object once to check the
  size limit and ZIP signature and compute SHA-256, moves it to a random key, and records it in `theme_files`.
- **Download:** unchanged token flow — `POST /api/downloads/:slug/token` issues a 5-minute single-use token
  (only its SHA-256 is stored). `GET /api/downloads/redeem/:token` atomically marks it used in Postgres
  (`UPDATE … WHERE used_at IS NULL`) and only then answers `302` to a **60-second signed URL** of the private
  object. Used / expired tokens get 410; a missing object returns 404 without burning the token.
- **Images:** processed with `sharp` (WebP, never upscaled) and stored in `theme-media`; `/media/themes/<file>`
  proxies them with long-lived immutable caching, so stored `src` values stay the same as locally.

Unfinished `pending/` uploads can be deleted from the bucket at any time.

## 3. Database: migrations, seed, admin

Postgres migrations live in `db/migrations-pg` (same schema as `db/migrations`, plus `004` which enables
Row Level Security with no policies so Supabase's public REST API cannot read any table — the app connects
as the table owner). The runner records each file in `schema_migrations`, runs each file in a transaction,
and never drops or resets anything. `npm run db:reset` and the theme import / media tools are local-MySQL only.

Run from any machine that can reach the database (use the **Session pooler** URL, port 5432, for scripts):

```bash
# PowerShell: $env:DB_CLIENT="postgres"; $env:DATABASE_URL="<session pooler URL>"
export DB_CLIENT=postgres
export DATABASE_URL='<session pooler URL>'   # never commit; shell history may keep it

npm run db:migrate -- --status
npm run db:migrate            # applies 001–004
npm run db:seed               # technologies + categories only (no demo themes)
npm run admin:create          # prompts for email, name and password (hidden)
```

`npm run db:cleanup-tokens` (expired tokens, old ad sessions) works on both drivers; schedule it daily
(e.g. Vercel Cron or Supabase scheduled function) if wanted.

## 4. Vercel project

- Framework preset: Next.js. Install `npm install`, build `npm run build` (defaults).
- Set the variables above for **Production** (and Preview if previews should work).
- Production deploys go through the live-consent gate; preview deploys are fine for testing.

## 5. Local Postgres check (optional)

```bash
DB_CLIENT=postgres DATABASE_URL=postgres://postgres@localhost:5432/themevault_test DATABASE_SSL=disable npm run db:migrate
```
