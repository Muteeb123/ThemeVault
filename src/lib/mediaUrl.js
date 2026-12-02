/** Site-relative media path prefix used in the database. */
export const MEDIA_URL_PREFIX = '/media/themes/';
const MEDIA_FILE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)$/;

/**
 * When R2_PUBLIC_MEDIA_URL is set, rewrite /media/themes/<file> to the public
 * R2 object URL so the browser (and next/image with unoptimized) load the file
 * directly from r2.dev instead of going through /_next/image and a 302.
 */
export function publicMediaSrc(src) {
  if (typeof src !== 'string') return src;
  if (/^https?:\/\//i.test(src)) return src;
  if (!src.startsWith(MEDIA_URL_PREFIX)) return src;
  const fileName = src.slice(MEDIA_URL_PREFIX.length);
  if (!MEDIA_FILE.test(fileName)) return src;
  const base = String(process.env.R2_PUBLIC_MEDIA_URL || '').trim().replace(/\/$/, '');
  return base ? `${base}/${fileName}` : src;
}
