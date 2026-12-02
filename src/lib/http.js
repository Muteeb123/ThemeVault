import 'server-only';

/** Best-effort client IP (first X-Forwarded-For hop when behind a proxy). Used only for rate limiting and audit. */
export function clientIpFrom(headerList) {
  const forwarded = headerList.get('x-forwarded-for');
  const ip = (forwarded ? forwarded.split(',')[0] : headerList.get('x-real-ip')) || 'unknown';
  return ip.trim().slice(0, 64);
}

function allowedHosts(headerList) {
  const hosts = new Set();
  const host = headerList.get('x-forwarded-host') || headerList.get('host');
  if (host) hosts.add(host.split(',')[0].trim().toLowerCase());
  for (const origin of (process.env.ADMIN_ALLOWED_ORIGINS || '').split(',')) {
    try {
      if (origin.trim()) hosts.add(new URL(origin.trim()).host.toLowerCase());
    } catch {
      /* ignore malformed entries */
    }
  }
  return hosts;
}

/**
 * CSRF guard for state-changing admin API requests: the Origin header must match
 * this site's host (plus SameSite=Lax cookies). Server Actions get the same check from Next.js.
 */
export function isSameOrigin(request) {
  const fetchSite = request.headers.get('sec-fetch-site');
  if (fetchSite && fetchSite !== 'same-origin') return false;
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    return allowedHosts(request.headers).has(new URL(origin).host.toLowerCase());
  } catch {
    return false;
  }
}

export const NO_STORE = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };

export function jsonError(status, error, message) {
  return Response.json({ ok: false, error, message }, { status, headers: NO_STORE });
}
