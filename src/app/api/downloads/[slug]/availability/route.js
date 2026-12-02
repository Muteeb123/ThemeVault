import { getDownloadAvailability } from '@/services/downloadService';

export const dynamic = 'force-dynamic';

const HEADERS = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };

/**
 * GET /api/downloads/:slug/availability
 * Reports whether a theme file can be downloaded. Never returns file paths or URLs.
 */
export async function GET(_request, { params }) {
  const { slug } = await params;
  const { status, body } = await getDownloadAvailability(slug);
  return Response.json(body, { status, headers: HEADERS });
}
