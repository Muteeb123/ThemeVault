import 'server-only';
import { createHash, createHmac, randomBytes } from 'node:crypto';

/**
 * Download token primitives.
 * - Tokens: 32 random bytes, base64url (43 chars). Only SHA-256(token) is stored.
 * - IP / user-agent: keyed HMAC-SHA256 (DOWNLOAD_IP_HASH_SECRET). If the secret is not set,
 *   a random per-process key is used, so hashes cannot be reversed or linked across restarts.
 */
export const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export const newToken = () => randomBytes(32).toString('base64url');
export const hashToken = (token) => createHash('sha256').update(token).digest('hex');

function hashKey() {
  if (process.env.DOWNLOAD_IP_HASH_SECRET) return process.env.DOWNLOAD_IP_HASH_SECRET;
  globalThis.__themevaultIpHashKey ??= randomBytes(32);
  return globalThis.__themevaultIpHashKey;
}

export function anonymize(value) {
  if (!value) return null;
  return createHmac('sha256', hashKey()).update(String(value)).digest('hex');
}
