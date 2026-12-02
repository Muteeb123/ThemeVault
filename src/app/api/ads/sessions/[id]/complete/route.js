import { NO_STORE, isSameOrigin, jsonError } from '@/lib/http';
import { completeAdSession } from '@/services/ads/sessions';

export const dynamic = 'force-dynamic';

/**
 * POST /api/ads/sessions/:id/complete  { slug }
 * Marks the ad session verified only if the SERVER clock shows min_seconds have passed, the
 * session is unexpired, not already completed, belongs to this browser and theme, and the
 * provider's own proof (SSV for real networks) checks out.
 */
export async function POST(request, { params }) {
  if (!isSameOrigin(request)) return jsonError(403, 'forbidden', 'Cross-site request blocked.');
  const { id } = await params;
  let body = {};
  try {
    body = await request.json();
  } catch {
    /* empty body is fine */
  }
  const result = await completeAdSession(id, request, body && typeof body === 'object' ? body : {});
  if (!result.ok) {
    return Response.json({ ok: false, reason: result.reason, message: result.message, ...(result.retryAfterMs ? { retryAfterMs: result.retryAfterMs } : {}) }, { status: result.status, headers: NO_STORE });
  }
  return Response.json(result.body, { status: 200, headers: NO_STORE });
}
