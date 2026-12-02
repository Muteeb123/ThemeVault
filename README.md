# ThemeVault — Phase 3 (Secure downloads)

Free, ad-supported theme and template distribution platform. Phase 1 delivered the
public frontend; Phase 2 adds MySQL, an admin panel and private theme uploads. "ThemeVault" is a placeholder name — change it
in `src/config/site.js`.

## Stack

Next.js (App Router) · React · JavaScript only · plain CSS + CSS Modules · lucide-react · mysql2 · ESLint · npm.
Ads (Phase 4) come next.

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
npm run lint
npm run build
npm start          # serve the production build
```

Optional: copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SITE_URL` to the public domain
(used by canonical URLs, Open Graph, sitemap and robots.txt).

## Where things live

| Path | Purpose |
| --- | --- |
| `src/config/site.js` | Branding: name, tagline, URL, contact email, logo, social links, SEO defaults, copyright, navigation |
| `src/config/brandColors.js` | Brand colours for generated icon / OG image / theme-color meta (CSS vars can't be used there) |
| `src/config/advertisements.js` | Ad placements (all disabled in Phase 1) |
| `src/config/downloads.js` | Public download messages and token TTL (5 min, for later phases) |
| `src/styles/tokens.css` | Design tokens: colours, fonts, sizes, weights, spacing, radii, motion, z-index, containers |
| `src/data/*.js` | Seed catalog (24 themes, 11 categories, 7 technologies, FAQs) |
| `src/services/themeService.js` | Public data-access layer (MySQL; dev-only seed fallback) |
| `src/services/catalog/` | `sqlCatalog.js` (MySQL) and `seedCatalog.js` (bundled data) |
| `src/services/admin/` | Admin data access and server-side validation |
| `src/lib/db.js` | Pooled mysql2 connection (server-only) |
| `src/lib/auth/` | Password hashing (scrypt), sessions, login lockout |
| `src/proxy.js` | Redirects `/admin/*` to the login page when there is no session cookie |
| `src/app/admin/` | Admin panel (login, themes, categories, technologies) and Server Actions |
| `src/app/api/admin/themes/[id]/` | Image and ZIP upload endpoints |
| `src/app/media/themes/[file]` | Serves admin-uploaded preview images |
| `db/migrations/` | Versioned SQL migrations |
| `scripts/` | `db:migrate`, `db:seed`, `db:reset`, `db:cleanup-tokens`, `admin:create` |
| `src/services/downloadService.js` | Server-only token issue + redeem (never returns paths or storage keys) |
| `src/services/downloadGate.js` | `canIssueDownload()` — the single hook for the Phase 4 ad step |
| `src/app/api/downloads/[slug]/token` | POST: issues a one-time download URL |
| `src/app/api/downloads/redeem/[token]` | GET: consumes the token and streams the ZIP |
| `src/app/api/downloads/[slug]/availability` | GET: availability only (no link) |
| `src/lib/catalogParams.js` | URL query parsing/serialization for search, filters, sort, pagination |
| `src/lib/seo.js`, `src/lib/structuredData.js` | Metadata and JSON-LD helpers |
| `private/themes/` | Private ZIP storage (outside `/public`, never served) |
| `storage/media/themes/` | Uploaded thumbnails/screenshots (outside `/public`) |
| `public/images/themes/` | Original placeholder screenshots generated for this project |

## Notes

- Download counts and popularity are **sample data**, labelled as such in the UI.
- Seeded themes have no file; clicking Download shows "File not found". Themes with an uploaded ZIP
  download through a single-use, five-minute link (see Phase 3 below).
- Download counts shown publicly are real, completed downloads only (no sample numbers are displayed).
- Legal pages are marked **Draft — pending legal review**. No contact details are invented.
- Search/filter/sort URLs are `noindex` and canonicalize to the clean listing page.

## Phase 2 setup (MySQL + admin)

You need MySQL 8+ or MariaDB 10.6+ (XAMPP, Laragon, WAMP or a standalone install all work).

1. **Create a database and a user** (once, in your MySQL client, with your own strong password):

   ```sql
   CREATE DATABASE themevault CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER 'themevault'@'localhost' IDENTIFIED BY 'choose-a-strong-password';
   GRANT ALL PRIVILEGES ON themevault.* TO 'themevault'@'localhost';
   ```

2. **Configure** — copy `.env.example` to `.env.local` and set `DB_HOST`, `DB_PORT`, `DB_USER`,
   `DB_PASSWORD`, `DB_NAME`. Never commit `.env.local`.

3. **Create the tables and load the catalog**

   ```bash
   npm run db:migrate   # applies db/migrations/*.sql once each (tracked in schema_migrations)
   npm run db:seed      # adds the categories and technologies (skips rows that exist); add -- --demo for the 24 demo themes
   ```

4. **Create your admin account** — prompts for email, name and password (min 12 characters, hidden):

   ```bash
   npm run admin:create
   ```

   Running it again for the same email resets that password and signs out its sessions.

5. Restart `npm run dev` and sign in at **/admin/login**.

### Commands

| Command | What it does |
| --- | --- |
| `npm run db:migrate` | Applies pending migrations. `-- --status` lists applied/pending. |
| `npm run db:seed` | Inserts missing categories and technologies (never overwrites admin edits). `-- --demo` also inserts the 24 demo themes. |
| `npm run db:reset -- --yes` | **Local development only**: drops all tables, migrates and seeds. Refuses unless `NODE_ENV=development` and `DB_HOST` is localhost. Never use on a shared, staging or production database. |
| `npm run admin:create` | Creates an admin or resets its password. |

Schema changes go in a **new** numbered file in `db/migrations/` (never edit an applied one).

### Behaviour without a database

- `npm run dev` with no `DB_*` variables: the public site uses the bundled seed data and logs a warning;
  the admin panel shows "Database not configured".
- Production (`next build` / `next start`) requires the database; missing `DB_*` is an error.
  `next build` reads the catalog to prerender pages, so the database must be reachable at build time.

### Security notes

- Passwords: Node's built-in scrypt with a random salt. No default admin or password exists.
- Sessions: random 256-bit token in an httpOnly, SameSite=Lax cookie (`Secure` in production);
  only its SHA-256 is stored, with a 12-hour expiry. Sign-out deletes it.
- Lockout: 5 failed sign-ins per email or 20 per IP within 15 minutes.
- CSRF: Server Actions are origin-checked by Next.js; upload APIs check the `Origin` header.
- Every admin page, action and API re-validates the session server-side; `proxy.js` only redirects
  visitors without a cookie.
- Uploads: images are checked by magic bytes (PNG/JPEG/WebP), size (`MAX_IMAGE_MB`, default 8) and
  dimensions (640×400 to 8000×8000). ZIPs are checked for the `PK` signature and size
  (`MAX_ARCHIVE_MB`, default 200), saved under a random name in `private/themes/` with their SHA-256.
  No URL serves archives.
- Back up `private/themes/` and `storage/` together with the database.
- `/admin` and `/api` are `noindex`, disallowed in robots.txt and excluded from the sitemap.

## Phase 3: secure downloads

Run `npm run db:migrate` once to apply `002_secure_downloads.sql`. It only adds the
`download_tokens` and `download_events` tables and a `themes.download_count` column.

**Flow**

1. The Download button sends `POST /api/downloads/<slug>/token`. This is same-origin only: the
   `Origin` header must match and `Sec-Fetch-Site` must not be cross-site.
2. The server checks the theme is **published** with a **current uploaded file**. It then calls
   `canIssueDownload(theme, request)` in `src/services/downloadGate.js` (always allows for now)
   and applies the rate limits.
3. It creates 32 random bytes (base64url), stores **only the SHA-256 hash** with a 5-minute expiry,
   and returns a relative URL: `/api/downloads/redeem/<token>`.
4. The browser navigates to that URL. `GET` consumes the token **atomically**
   (`UPDATE … WHERE used_at IS NULL AND expires_at > now`), so only one request can win.
   The ZIP is then streamed from private storage as an attachment named `<slug>-v<version>.zip`.
   There is no redirect and no static URL, and the storage key is never sent.
5. A completed redeem adds one `download_events` row (theme, file version, time only) and
   increments `themes.download_count`.

**Failures**

- Used or expired link: **410**. Unknown link: **404**. Both return a small noindex HTML page
  with a link back to the theme, or JSON when the request sends `Accept: application/json`.
- If the file is missing on disk, the error is logged and the request returns **404**.
  The token is **not** consumed.
- `HEAD` returns 405 and never consumes a token.
- Next.js 16 removes `Content-Length` from route-handler responses, so downloads are sent chunked.

**Rate limits** (per keyed IP hash, within `DOWNLOAD_RATE_WINDOW_MINUTES`, default 10)

- 10 links per IP (`DOWNLOAD_RATE_LIMIT_PER_IP`).
- 5 links per IP for one theme (`DOWNLOAD_RATE_LIMIT_PER_THEME`).
- Over the limit, the endpoint returns 429 with `Retry-After`.

Set `DOWNLOAD_IP_HASH_SECRET` to a long random value in production. Without it, a random key is
generated at startup.

**Cleanup**

Expired tokens older than a day are deleted opportunistically, at most 500 each time a link is
issued. You can also run `npm run db:cleanup-tokens` (or `-- --hours=6`), for example daily.

**Phase 4 hook**

Ad verification belongs only in `canIssueDownload()`. Return
`{ ok: false, status: 403, reason: 'ad_required', message }` to refuse a link; the token endpoint
and the Download button already handle that response.

**Admin**

The themes list shows real download counts. Each theme's edit page shows the total, the last
7 days and the 10 most recent downloads.

## Phase 4: advertisements

Ads are **off by default**. Everything is controlled from **Admin → Ads** (`/admin/ads`) and stored in the `ad_settings` table (migration `003_advertisements.sql`; a missing row means "all off"). Settings are cached for 30 seconds and saving refreshes the public pages.

| Setting | Effect |
| --- | --- |
| Enable ads | Master switch. Off → no ad slots anywhere and the Phase 3 direct download flow. |
| Theme listing / Theme page | Display slots: after the `/themes` results grid, and under the download panel. Never in the hero or above-the-fold discovery. |
| Download step | A short ad (countdown) before the link is created; the visitor can skip it. |
| Require a verified ad | The server refuses download links (`403 ad_required`) until this browser has a verified ad session for that theme. Implies the download step. |
| Provider | `test` (built in). `display-script` and `rewarded-ssv` are adapter skeletons marked **not configured** and cannot be selected. |
| Minimum ad time | 5–60 seconds (default 15), measured by the server clock. |
| Test mode | Labels everything "Test advertisement". Always on with the test provider. |

**Try it:** log in at `/admin/login` → **Ads** → tick *Enable ads*, the placements you want and *Require a verified ad* → Save. Open `/themes` (listing slot) and a theme with a file (theme-page slot) and click **Download for free**: the test ad counts down, then **Continue to download** fetches the file. Turn the master switch off to go back to direct downloads.

### How the download ad is verified

1. `POST /api/ads/sessions { slug }` — same-origin only, rate limited per IP (`ADS_SESSION_RATE_LIMIT_PER_IP`, default 20 per 10 minutes); the theme must be published with a file. Creates an `ad_sessions` row (expires in 10 minutes) and sets an httpOnly cookie `tv_ad` (path `/api/`, SameSite=Strict) holding a random secret; only its SHA-256 is stored, plus keyed hashes of IP and user agent.
2. The browser shows the ad with a countdown (live-region announcements, Esc/Cancel, reduced-motion friendly).
3. `POST /api/ads/sessions/:id/complete` — the server checks the cookie secret and user agent, that the session is not expired or already completed, that it is for the same theme, and that `min_seconds` passed **on the server clock** (`425 too_early` otherwise). The provider's `verifyCompletion` adds its own proof (for real rewarded networks: a signed server-side-verification callback). Only then are `completed_at`/`verified_at` set, atomically.
4. `POST /api/downloads/:slug/token` → `canIssueDownload` (`src/services/downloadGate.js`) atomically consumes **one** verified, unconsumed session for that theme from this browser, then the Phase 3 single-use link is issued. One ad = one link.

Honest limits: the test provider only proves that the time passed, not that anyone looked at the ad. A determined user can script the two requests and wait 15 seconds; the rate limits bound how often.

### Code

- `src/services/ads/registry.js` — provider registry; interface: `renderPlacement(placement)`, `startRewarded({ minSeconds })`, `verifyCompletion({ session, request, body })`, `isConfigured()`, `supports`.
- `src/services/ads/providers/` — `test.js` (house creatives + timer), `displayScript.js` and `rewardedSsv.js` (skeletons with implementation notes).
- `src/services/ads/settings.js` (cached settings, `adModes`), `sessions.js` (start / complete / consume / stats), `validation.js`.
- `src/components/advertisements/AdSlot.jsx` — server component; renders nothing at all when off, otherwise a labelled slot with reserved height (no layout shift).
- `src/components/downloads/AdCountdown.jsx` — the download ad dialog.
- Ad routes live under `/api/` (noindex, `no-store`, disallowed in robots.txt). `npm run db:cleanup-tokens` also deletes ad sessions older than 8 days.

## Deploying (Vercel + Supabase)

See [docs/DEPLOY.md](docs/DEPLOY.md). Local development stays on MySQL + disk (`DB_CLIENT=mysql`, `STORAGE_DRIVER=local`); production uses `DB_CLIENT=postgres` and `STORAGE_DRIVER=r2` (Cloudflare R2 for files; Supabase remains the database).
