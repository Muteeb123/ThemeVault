import 'server-only';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

/**
 * Storage locations (never inside /public, never sent to the client).
 * - Theme archives: PRIVATE_STORAGE_DIR (default ./private/themes). Not served by any route.
 * - Uploaded preview images: MEDIA_STORAGE_DIR (default ./storage/media/themes), served read-only by /media/themes/[file].
 */
const ROOT = process.cwd();
const PUBLIC_DIR = path.resolve(/*turbopackIgnore: true*/ ROOT, 'public');

function resolveDir(value, fallback) {
  const dir = path.resolve(/*turbopackIgnore: true*/ ROOT, value || fallback);
  if (dir === PUBLIC_DIR || dir.startsWith(PUBLIC_DIR + path.sep)) {
    throw new Error('Storage directories must not be inside public/.');
  }
  return dir;
}

export const archiveDir = () => resolveDir(process.env.PRIVATE_STORAGE_DIR, 'private/themes');
export const mediaDir = () => resolveDir(process.env.MEDIA_STORAGE_DIR, 'storage/media/themes');

export const ARCHIVE_KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const MEDIA_FILE = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.(png|jpg|webp)$/;
export const MEDIA_URL_PREFIX = '/media/themes/';

export async function ensureDir(dir) {
  await mkdir(dir, { recursive: true });
  return dir;
}

/** Absolute path for an archive storage key (validated; no path traversal possible). */
export function archivePath(key) {
  if (!ARCHIVE_KEY.test(key)) throw new Error('Invalid storage key');
  return path.join(/*turbopackIgnore: true*/ archiveDir(), `${key}.zip`);
}

export function mediaPath(fileName) {
  if (!MEDIA_FILE.test(fileName)) throw new Error('Invalid media file name');
  return path.join(/*turbopackIgnore: true*/ mediaDir(), fileName);
}

export function maxArchiveBytes() {
  const mb = Number(process.env.MAX_ARCHIVE_MB || 200);
  return Math.max(1, Number.isFinite(mb) ? mb : 200) * 1024 * 1024;
}

export const MAX_IMAGE_BYTES = () => Math.max(1, Number(process.env.MAX_IMAGE_MB || 8)) * 1024 * 1024;
