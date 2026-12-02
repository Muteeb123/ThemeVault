import { MEDIA_FILE } from '@/lib/storage/paths';
import { getStorage, publicMediaUrl } from '@/lib/storage/driver';

/**
 * GET /media/themes/:file — serves admin-uploaded preview images (thumbnails, screenshots).
 * Only random-named image files are accepted; archives are never reachable here.
 * When STORAGE_DRIVER=r2 and R2_PUBLIC_MEDIA_URL is set, this redirects to the public object.
 */
const TYPES = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };

export async function GET(_request, { params }) {
  const { file } = await params;
  const match = MEDIA_FILE.exec(file);
  if (!match) return new Response('Not found', { status: 404 });
  const publicUrl = publicMediaUrl(file);
  if (publicUrl) {
    return new Response(null, {
      status: 302,
      headers: {
        Location: publicUrl,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  }
  try {
    const body = await getStorage().readMedia(file);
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
