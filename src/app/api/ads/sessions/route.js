import { NO_STORE, isSameOrigin, jsonError } from '@/lib/http';
import { AD_COOKIE, AD_SESSION_TTL_SECONDS, adCookieOptions, startAdSession } from '@/services/ads/sessions';

export const dynamic = 'force-dynamic';

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

/**
 * POST /api/ads/sessions  { slug }
 * Starts a download ad session for a published theme with a file. Same-origin only, rate limited
 * per IP. Binds the session to this browser with an httpOnly cookie (path /api/, SameSite=Strict).
 */
export async function POST(request) {
  if (!isSameOrigin(request)) return jsonError(403, 'forbidden', 'Cross-site request blocked.');
  const { slug } = await readJson(request);
  const result = await startAdSession(slug, request);
  if (!result.ok) {
    const headers = { ...NO_STORE, ...(result.retryAfter ? { 'Retry-After': String(result.retryAfter) } : {}) };
    return Response.json({ ok: false, reason: result.reason, message: result.message }, { status: result.status, headers });
  }
  const response = Response.json(result.body, { status: 201, headers: NO_STORE });
  const options = adCookieOptions(AD_SESSION_TTL_SECONDS);
  const cookie = [`${AD_COOKIE}=${result.secret}`, `Path=${options.path}`, `Max-Age=${options.maxAge}`, 'HttpOnly', 'SameSite=Strict', options.secure ? 'Secure' : null].filter(Boolean).join('; ');
  response.headers.append('Set-Cookie', cookie);
  return response;
}
