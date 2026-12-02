import 'server-only';
import { randomBytes } from 'node:crypto';
import { isDbConfigured, query } from '@/lib/db';
import { clientIpFrom } from '@/lib/http';
import { anonymize, hashToken } from '@/lib/downloads/tokens';
import { getProvider } from './registry';
import { adModes, getAdSettings } from './settings';

/**
 * Server-verified ad sessions for the download gate (Phase 4).
 *
 *   start    → POST /api/ads/sessions            creates a session, sets an httpOnly cookie secret
 *   complete → POST /api/ads/sessions/:id/complete  server clock must show ≥ min_seconds elapsed,
 *                                                  same browser (cookie + user-agent), not expired,
 *                                                  provider proof OK → verified
 *   consume  → consumeVerifiedSession(theme, request)  (called by the download gate) atomically
 *                                                  marks ONE verified session for that theme as used
 *
 * The test provider's proof is time only: it shows the countdown ran its course, not that anyone watched.
 */
export const AD_COOKIE = 'tv_ad';
const ttl = Number.parseInt(process.env.ADS_SESSION_TTL_SECONDS ?? '', 10);
/** Ad session lifetime: ADS_SESSION_TTL_SECONDS (10–1800, default 600 = 10 minutes). */
export const AD_SESSION_TTL_SECONDS = Number.isFinite(ttl) ? Math.min(1800, Math.max(10, ttl)) : 600;
const PUBLIC_ID = /^[a-f0-9]{32}$/;
const SECRET = /^[A-Za-z0-9_-]{43}$/;
const SLUG = /^[a-z0-9-]{1,100}$/;

const fail = (status, reason, message, extra = {}) => ({ ok: false, status, reason, message, ...extra });

export function adCookieOptions(maxAge) {
  const secure = process.env.ADMIN_COOKIE_SECURE ? process.env.ADMIN_COOKIE_SECURE === 'true' : process.env.NODE_ENV === 'production';
  return { httpOnly: true, secure, sameSite: 'strict', path: '/api/', maxAge };
}

export function adRateSettings() {
  const limit = Number.parseInt(process.env.ADS_SESSION_RATE_LIMIT_PER_IP ?? '', 10);
  const windowMinutes = Number.parseInt(process.env.ADS_SESSION_RATE_WINDOW_MINUTES ?? '', 10);
  return {
    perIp: Number.isFinite(limit) && limit > 0 ? limit : 20,
    windowMinutes: Number.isFinite(windowMinutes) && windowMinutes > 0 ? windowMinutes : 10,
  };
}

function readSecret(request) {
  const value = request.cookies?.get?.(AD_COOKIE)?.value;
  return typeof value === 'string' && SECRET.test(value) ? value : null;
}

export async function startAdSession(slug, request) {
  if (typeof slug !== 'string' || !SLUG.test(slug)) return fail(404, 'not_found', 'Theme not found.');
  if (!isDbConfigured()) return fail(409, 'ads_off', 'Ads are not enabled.');
  const settings = await getAdSettings();
  const modes = adModes(settings);
  if (modes.download === 'off') return fail(409, 'ads_off', 'Ads are not enabled for downloads.');
  const provider = getProvider(settings.provider);
  if (!provider?.isConfigured() || !provider.supports.rewarded) return fail(503, 'provider_unavailable', 'The ad provider is not available right now.');

  const [theme] = await query(
    `SELECT t.id, t.slug FROM themes t
     WHERE t.slug = ? AND t.status = 'published' AND t.file_available = 1
       AND EXISTS (SELECT 1 FROM theme_files f WHERE f.theme_id = t.id AND f.is_current = 1)`,
    [slug],
  );
  if (!theme) {
    const [exists] = await query("SELECT id FROM themes WHERE slug = ? AND status = 'published'", [slug]);
    return exists ? fail(200, 'file_not_found', 'This theme has no download file yet.') : fail(404, 'not_found', 'Theme not found.');
  }

  const ipHash = anonymize(clientIpFrom(request.headers));
  const rate = adRateSettings();
  const [recent] = await query('SELECT COUNT(*) AS total FROM ad_sessions WHERE ip_hash = ? AND started_at > DATE_SUB(UTC_TIMESTAMP(3), INTERVAL ? MINUTE)', [ipHash, rate.windowMinutes]);
  if (Number(recent.total) >= rate.perIp) {
    return fail(429, 'rate_limited', 'Too many download attempts. Please wait a few minutes and try again.', { retryAfter: rate.windowMinutes * 60 });
  }

  const publicId = randomBytes(16).toString('hex');
  const secret = randomBytes(32).toString('base64url');
  const minSeconds = settings.minWatchSeconds;
  await query(
    `INSERT INTO ad_sessions (public_id, secret_hash, theme_id, provider, is_test, min_seconds, started_at, expires_at, ip_hash, ua_hash)
     VALUES (?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(3), DATE_ADD(UTC_TIMESTAMP(3), INTERVAL ? SECOND), ?, ?)`,
    [publicId, hashToken(secret), theme.id, provider.id, settings.testMode || provider.id === 'test' ? 1 : 0, minSeconds, AD_SESSION_TTL_SECONDS, ipHash, anonymize(request.headers.get('user-agent'))],
  );
  query('DELETE FROM ad_sessions WHERE started_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL 8 DAY) LIMIT 500').catch(() => {});

  return {
    ok: true,
    status: 201,
    secret,
    body: {
      ok: true,
      sessionId: publicId,
      minSeconds,
      expiresInSeconds: AD_SESSION_TTL_SECONDS,
      required: modes.download === 'required',
      testMode: settings.testMode || provider.id === 'test',
      ad: provider.startRewarded({ minSeconds, theme }),
    },
  };
}

export async function completeAdSession(publicId, request, body = {}) {
  if (typeof publicId !== 'string' || !PUBLIC_ID.test(publicId) || !isDbConfigured()) return fail(404, 'not_found', 'Ad session not found.');
  const secret = readSecret(request);
  const [session] = await query(
    `SELECT s.*, t.slug, (s.expires_at > UTC_TIMESTAMP(3)) AS live,
            TIMESTAMPDIFF(MICROSECOND, s.started_at, UTC_TIMESTAMP(3)) / 1000 AS elapsed_ms
     FROM ad_sessions s JOIN themes t ON t.id = s.theme_id WHERE s.public_id = ? LIMIT 1`,
    [publicId],
  );
  // Same answer for "unknown" and "not your session" so ids cannot be probed.
  if (!session || !secret || hashToken(secret) !== session.secret_hash) return fail(404, 'not_found', 'Ad session not found.');
  if (session.ua_hash !== anonymize(request.headers.get('user-agent'))) return fail(404, 'not_found', 'Ad session not found.');
  if (body.slug && body.slug !== session.slug) return fail(409, 'theme_mismatch', 'This ad session belongs to a different theme.');
  if (session.completed_at) return fail(409, 'already_completed', 'This ad session has already been completed.');
  if (!session.live) return fail(410, 'expired', 'This ad session has expired. Please start the download again.');

  const remainingMs = session.min_seconds * 1000 - Number(session.elapsed_ms);
  if (remainingMs > 0) return fail(425, 'too_early', 'The ad has not finished yet.', { retryAfterMs: Math.ceil(remainingMs) });

  const provider = getProvider(session.provider);
  const proof = provider ? await provider.verifyCompletion({ session, request, body }) : { ok: false, reason: 'provider_unknown' };
  if (!proof.ok) return fail(403, proof.reason ?? 'not_verified', 'The ad could not be verified.');

  // Atomic: only one request can complete a session; the elapsed and expiry checks are repeated in SQL.
  const result = await query(
    `UPDATE ad_sessions SET completed_at = UTC_TIMESTAMP(3), verified_at = UTC_TIMESTAMP(3)
     WHERE id = ? AND completed_at IS NULL AND expires_at > UTC_TIMESTAMP(3)
       AND started_at <= DATE_SUB(UTC_TIMESTAMP(3), INTERVAL min_seconds SECOND)`,
    [session.id],
  );
  if (result.affectedRows !== 1) return fail(409, 'already_completed', 'This ad session has already been completed.');
  return { ok: true, status: 200, body: { ok: true, verified: true } };
}

/**
 * Atomically consumes one verified, unconsumed, unexpired session for this theme that belongs
 * to this browser (cookie secret + user-agent hash). Returns true only for the single winner.
 */
export async function consumeVerifiedSession(theme, request) {
  const secret = readSecret(request);
  if (!secret) return false;
  const result = await query(
    `UPDATE ad_sessions SET consumed_at = UTC_TIMESTAMP(3)
     WHERE secret_hash = ? AND theme_id = ? AND ua_hash <=> ? AND verified_at IS NOT NULL
       AND consumed_at IS NULL AND expires_at > UTC_TIMESTAMP(3)`,
    [hashToken(secret), theme.id, anonymize(request.headers.get('user-agent'))],
  );
  return result.affectedRows === 1;
}

/** Admin stats: last 7 days. */
export async function getAdSessionStats(days = 7) {
  if (!isDbConfigured()) return null;
  try {
    const [row] = await query(
      `SELECT COUNT(*) AS started, COUNT(completed_at) AS completed, COUNT(verified_at) AS verified, COUNT(consumed_at) AS consumed,
              SUM(CASE WHEN completed_at IS NULL AND expires_at <= UTC_TIMESTAMP(3) THEN 1 ELSE 0 END) AS abandoned
       FROM ad_sessions WHERE started_at > DATE_SUB(UTC_TIMESTAMP(3), INTERVAL ? DAY)`,
      [days],
    );
    return Object.fromEntries(Object.entries(row).map(([key, value]) => [key, Number(value ?? 0)]));
  } catch {
    return null;
  }
}
