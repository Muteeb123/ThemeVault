import { readFile } from 'node:fs/promises';
import { MEDIA_FILE, mediaPath } from '@/lib/storage/paths';

/**
 * GET /media/themes/:file — serves admin-uploaded preview images (thumbnails, screenshots).
 * Only random-named image files are accepted; archives are never reachable here.
 */
const TYPES = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };

export async function GET(_request, { params }) {
  const { file } = await params;
  const match = MEDIA_FILE.exec(file);
  if (!match) return new Response('Not found', { status: 404 });
  try {
    const body = await readFile(mediaPath(file));
    return new Response(body, {
      headers: {
        'Content-Type': TYPES[match[2]],
        'Content-Length': String(body.length),
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'",
      },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
