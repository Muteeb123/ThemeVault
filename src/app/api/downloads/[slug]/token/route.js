import { NO_STORE, isSameOrigin, jsonError } from '@/lib/http';
import { issueDownloadToken } from '@/services/downloadService';

export const dynamic = 'force-dynamic';

/**
 * POST /api/downloads/:slug/token
 * Issues a single-use download URL (valid 5 minutes) for a published theme with a file.
 * Same-origin only; rate limited per IP and per IP+theme. Never returns paths or storage keys.
 */
export async function POST(request, { params }) {
  if (!isSameOrigin(request)) return jsonError(403, 'forbidden', 'Cross-site request blocked.');
  const { slug } = await params;
  const result = await issueDownloadToken(slug, request);
  if (!result.ok) {
    const headers = { ...NO_STORE, ...(result.retryAfter ? { 'Retry-After': String(result.retryAfter) } : {}) };
    return Response.json({ ok: false, reason: result.reason, message: result.message }, { status: result.status, headers });
  }
  return Response.json({ ok: true, url: result.url, expiresInSeconds: result.expiresInSeconds }, { status: 201, headers: NO_STORE });
}
