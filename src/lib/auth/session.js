import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { isDbConfigured, query } from '@/lib/db';
import { clientIpFrom, isSameOrigin, jsonError } from '@/lib/http';
import { LOGIN_PATH, SESSION_COOKIE, SESSION_TTL_HOURS } from './constants';

/**
 * Admin sessions: a random 256-bit token lives only in an httpOnly cookie;
 * the database stores its SHA-256 hash with an expiry.
 */
const hashToken = (token) => createHash('sha256').update(token).digest('hex');

function cookieOptions(maxAge) {
  const secure = process.env.ADMIN_COOKIE_SECURE ? process.env.ADMIN_COOKIE_SECURE === 'true' : process.env.NODE_ENV === 'production';
  return { httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge };
}

export async function createSession(adminId) {
  const token = randomBytes(32).toString('base64url');
  const headerList = await headers();
  await query(
    'INSERT INTO admin_sessions (admin_id, token_hash, expires_at, ip, user_agent) VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? HOUR), ?, ?)',
    [adminId, hashToken(token), SESSION_TTL_HOURS, clientIpFrom(headerList), (headerList.get('user-agent') || '').slice(0, 255)],
  );
  // Housekeeping: drop expired sessions.
  await query('DELETE FROM admin_sessions WHERE expires_at < UTC_TIMESTAMP()');
  (await cookies()).set(SESSION_COOKIE, token, cookieOptions(SESSION_TTL_HOURS * 3600));
}

async function findAdminByToken(token) {
  if (!token || token.length > 100 || !isDbConfigured()) return null;
  const rows = await query(
    `SELECT a.id, a.email, a.name FROM admin_sessions s JOIN admins a ON a.id = s.admin_id
     WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP() LIMIT 1`,
    [hashToken(token)],
  );
  return rows[0] ?? null;
}

/** Current admin for this request (or null). Cached per request. */
export const getCurrentAdmin = cache(async () => findAdminByToken((await cookies()).get(SESSION_COOKIE)?.value));

/** For admin pages and Server Actions: redirects to the login page when not signed in. */
export async function requireAdmin() {
  const admin = await getCurrentAdmin();
  if (!admin) redirect(LOGIN_PATH);
  return admin;
}

/**
 * For admin API route handlers: returns { admin } or { response } with 401/403.
 * State-changing methods must also pass the same-origin (CSRF) check.
 */
export async function authorizeApiRequest(request) {
  if (!['GET', 'HEAD'].includes(request.method) && !isSameOrigin(request)) {
    return { response: jsonError(403, 'forbidden', 'Cross-site request blocked.') };
  }
  const admin = await findAdminByToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!admin) return { response: jsonError(401, 'unauthorized', 'Sign in required.') };
  return { admin };
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token && isDbConfigured()) await query('DELETE FROM admin_sessions WHERE token_hash = ?', [hashToken(token)]);
  store.set(SESSION_COOKIE, '', cookieOptions(0));
}
