import 'server-only';
import { headers } from 'next/headers';
import { query } from '@/lib/db';
import { clientIpFrom } from '@/lib/http';
import { LOCKOUT } from './constants';
import { getDummyHash, verifyPassword } from './password.mjs';
import { createSession } from './session';

const GENERIC_ERROR = 'Email or password is incorrect.';
const LOCKED_ERROR = `Too many failed sign-in attempts. Please wait ${LOCKOUT.windowMinutes} minutes and try again.`;

async function recentFailures(column, value) {
  const [row] = await query(
    `SELECT COUNT(*) AS failures FROM login_attempts
     WHERE ${column} = ? AND success = 0 AND created_at > DATE_SUB(UTC_TIMESTAMP(), INTERVAL ? MINUTE)`,
    [value, LOCKOUT.windowMinutes],
  );
  return Number(row.failures);
}

/**
 * Verifies credentials with lockout: max 5 failures per email and 20 per IP
 * within 15 minutes. The response never reveals whether an email exists.
 * @returns {{ ok: true } | { ok: false, error: string }}
 */
export async function attemptLogin(rawEmail, password) {
  const email = String(rawEmail || '').trim().toLowerCase().slice(0, 190);
  const ip = clientIpFrom(await headers());

  if ((await recentFailures('email', email)) >= LOCKOUT.maxPerEmail || (await recentFailures('ip', ip)) >= LOCKOUT.maxPerIp) {
    return { ok: false, error: LOCKED_ERROR };
  }

  const [admin] = await query('SELECT id, password_hash, locked_until > UTC_TIMESTAMP() AS is_locked FROM admins WHERE email = ? LIMIT 1', [email]);
  // Always run scrypt so response time doesn't reveal unknown emails.
  const valid = await verifyPassword(String(password || '').slice(0, 1024), admin?.password_hash ?? (await getDummyHash()));

  if (admin?.is_locked) return { ok: false, error: LOCKED_ERROR };

  if (!admin || !valid) {
    await query('INSERT INTO login_attempts (email, ip, success, created_at) VALUES (?, ?, 0, UTC_TIMESTAMP())', [email, ip]);
    if (admin) {
      await query(
        // locked_until is assigned first and compares against the incremented count, so MySQL
        // (left-to-right SET) and Postgres (old values) behave the same.
        `UPDATE admins SET locked_until = CASE WHEN failed_attempts + 1 >= ? THEN DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? MINUTE) ELSE locked_until END,
           failed_attempts = failed_attempts + 1
         WHERE id = ?`,
        [LOCKOUT.maxPerEmail, LOCKOUT.windowMinutes, admin.id],
      );
    }
    return { ok: false, error: GENERIC_ERROR };
  }

  await query('INSERT INTO login_attempts (email, ip, success, created_at) VALUES (?, ?, 1, UTC_TIMESTAMP())', [email, ip]);
  await query('UPDATE admins SET failed_attempts = 0, locked_until = NULL, last_login_at = UTC_TIMESTAMP() WHERE id = ?', [admin.id]);
  await query('DELETE FROM login_attempts WHERE created_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL 30 DAY)');
  await createSession(admin.id);
  return { ok: true };
}
