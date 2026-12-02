import 'server-only';
import { isDbConfigured, query } from '@/lib/db';
import { clientIpFrom } from '@/lib/http';
import { downloadSettings } from '@/lib/downloads/config';
import { TOKEN_PATTERN, anonymize, hashToken, newToken } from '@/lib/downloads/tokens';
import { StorageNotFoundError, getStorage } from '@/lib/storage/driver';
import { downloadConfig } from '@/config/downloads';
import { getThemeFileStatus } from '@/services/themeService';
import { canIssueDownload } from '@/services/downloadGate';

/**
 * Server-only download service (Phase 3).
 *
 *   1. issueDownloadToken(slug, request): theme must be published with a current file,
 *      rate limits must pass, then the download gate (Phase 4 ads) must allow it.
 *      Returns a relative one-time URL; only SHA-256(token) is stored, expiring in 5 minutes.
 *   2. redeemDownloadToken(token, request): atomically marks the token used and streams
 *      the private archive. Used, expired or unknown tokens fail. Storage keys never leave the server.
 */

const SLUG = /^[a-z0-9-]{1,100}$/;
const fail = (status, reason, message, extra = {}) => ({ ok: false, status, reason, message, ...extra });

/** Public availability check (no link, no token). */
export async function getDownloadAvailability(slug) {
  if (typeof slug !== 'string' || !SLUG.test(slug)) return { status: 404, body: { available: false, error: 'not_found', message: 'Theme not found.' } };
  const file = await getThemeFileStatus(slug);
  if (!file.exists) return { status: 404, body: { available: false, error: 'not_found', message: 'Theme not found.' } };
  if (!file.isAvailable) return { status: 200, body: { available: false, reason: 'file_not_found', message: downloadConfig.messages.unavailable } };
  return { status: 200, body: { available: true } };
}

async function findDownloadableTheme(slug) {
  const [theme] = await query("SELECT id, slug, title, file_available FROM themes WHERE slug = ? AND status = 'published'", [slug]);
  if (!theme) return { theme: null };
  if (!theme.file_available) return { theme, file: null };
  const [file] = await query('SELECT id FROM theme_files WHERE theme_id = ? AND is_current = 1 ORDER BY id DESC LIMIT 1', [theme.id]);
  return { theme, file: file ?? null };
}

async function countRecent(where, params, windowMinutes) {
  const [row] = await query(`SELECT COUNT(*) AS total FROM download_tokens WHERE ${where} AND created_at > DATE_SUB(UTC_TIMESTAMP(), INTERVAL ? MINUTE)`, [...params, windowMinutes]);
  return Number(row.total);
}

export async function issueDownloadToken(slug, request) {
  if (typeof slug !== 'string' || !SLUG.test(slug)) return fail(404, 'not_found', 'Theme not found.');
  if (!isDbConfigured()) {
    // Development seed fallback: seed themes have no files.
    const status = await getThemeFileStatus(slug);
    return status.exists ? fail(200, 'file_not_found', downloadConfig.messages.unavailable) : fail(404, 'not_found', 'Theme not found.');
  }

  const { theme, file } = await findDownloadableTheme(slug);
  if (!theme) return fail(404, 'not_found', 'Theme not found.');
  // The theme exists but has no file: a normal answer (200, ok:false), like the Phase 1 availability check.
  if (!file) return fail(200, 'file_not_found', downloadConfig.messages.unavailable);

  const settings = downloadSettings();
  const ipHash = anonymize(clientIpFrom(request.headers));
  const [ipCount, themeCount] = await Promise.all([
    countRecent('issued_ip_hash = ?', [ipHash], settings.windowMinutes),
    countRecent('issued_ip_hash = ? AND theme_id = ?', [ipHash, theme.id], settings.windowMinutes),
  ]);
  if (ipCount >= settings.perIp || themeCount >= settings.perIpPerTheme) {
    return fail(429, 'rate_limited', downloadConfig.messages.rateLimited, { retryAfter: settings.windowMinutes * 60 });
  }

  // Gate last: it may consume a verified ad session, so nothing after it should refuse.
  const gate = await canIssueDownload(theme, request);
  if (!gate.ok) return fail(gate.status ?? 403, gate.reason ?? 'not_allowed', gate.message ?? 'This download is not available right now.');

  const token = newToken();
  await query(
    `INSERT INTO download_tokens (token_hash, theme_id, theme_file_id, created_at, expires_at, issued_ip_hash, issued_ua_hash)
     VALUES (?, ?, ?, UTC_TIMESTAMP(), DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? SECOND), ?, ?)`,
    [hashToken(token), theme.id, file.id, settings.ttlSeconds, ipHash, anonymize(request.headers.get('user-agent'))],
  );
  // Opportunistic cleanup of long-expired tokens (bounded so it never slows a request much).
  query('DELETE FROM download_tokens WHERE expires_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY) LIMIT 500').catch(() => {});

  return { ok: true, status: 201, url: `/api/downloads/redeem/${token}`, expiresInSeconds: settings.ttlSeconds };
}

function cleanFileName(slug, version) {
  const safeSlug = String(slug).replace(/[^a-z0-9-]/g, '') || 'theme';
  const safeVersion = String(version).replace(/[^0-9.]/g, '') || '1.0.0';
  return `${safeSlug}-v${safeVersion}.zip`;
}

/**
 * Validates and consumes a token, then returns an open file handle to stream.
 * Order: look up → check theme/file → open the file on disk → atomically consume.
 * A missing file is logged and reported as 404 WITHOUT consuming the token.
 */
export async function redeemDownloadToken(token, request) {
  if (typeof token !== 'string' || !TOKEN_PATTERN.test(token) || !isDbConfigured()) return fail(404, 'invalid', 'This download link is not valid.');
  const tokenHash = hashToken(token);
  const [row] = await query(
    `SELECT k.id, k.used_at, (k.expires_at > UTC_TIMESTAMP()) AS live, t.id AS theme_id, t.slug, t.title, t.version, t.status, t.file_available,
            f.id AS file_id, f.storage_key, f.size_bytes
     FROM download_tokens k JOIN themes t ON t.id = k.theme_id JOIN theme_files f ON f.id = k.theme_file_id
     WHERE k.token_hash = ? LIMIT 1`,
    [tokenHash],
  );
  if (!row) return fail(404, 'invalid', 'This download link is not valid.');
  const theme = { slug: row.slug, title: row.title };
  if (row.used_at) return fail(410, 'used', 'This download link has already been used.', { theme });
  if (!row.live) return fail(410, 'expired', 'This download link has expired.', { theme });
  if (row.status !== 'published' || !row.file_available) return fail(404, 'unavailable', downloadConfig.messages.unavailable, { theme });

  // Prepare the delivery BEFORE consuming, so a missing file never burns the token:
  // local disk → open stream; Supabase → 60-second signed URL of the private object.
  const storage = getStorage();
  const fileName = cleanFileName(row.slug, row.version);
  let delivery;
  try {
    delivery = storage.directUploads
      ? { kind: 'redirect', url: await storage.archiveDownloadUrl(row.storage_key, fileName), size: Number(row.size_bytes), close: async () => {} }
      : { kind: 'stream', ...(await storage.openArchive(row.storage_key)) };
  } catch (error) {
    if (!(error instanceof StorageNotFoundError)) throw error;
    console.error(`[ThemeVault] Download file missing for theme #${row.theme_id} (file #${row.file_id})`);
    return fail(404, 'file_missing', downloadConfig.messages.unavailable, { theme });
  }

  try {
    // Atomic single use: only one concurrent request can flip used_at.
    const result = await query(
      'UPDATE download_tokens SET used_at = UTC_TIMESTAMP(), redeemed_ip_hash = ? WHERE id = ? AND used_at IS NULL AND expires_at > UTC_TIMESTAMP()',
      [anonymize(clientIpFrom(request.headers)), row.id],
    );
    if (result.affectedRows !== 1) {
      await delivery.close();
      return fail(410, 'used', 'This download link has already been used.', { theme });
    }
    await Promise.all([
      query('INSERT INTO download_events (theme_id, theme_file_id, file_version, created_at) VALUES (?, ?, ?, UTC_TIMESTAMP())', [row.theme_id, row.file_id, row.version]),
      query('UPDATE themes SET download_count = download_count + 1, updated_at = updated_at WHERE id = ?', [row.theme_id]),
    ]);
    return { ok: true, delivery, size: delivery.size, fileName };
  } catch (error) {
    await delivery.close().catch(() => {});
    throw error;
  }
}
