import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { revalidatePath } from 'next/cache';
import { authorizeApiRequest } from '@/lib/auth/session';
import { NO_STORE, jsonError } from '@/lib/http';
import { IMAGE_RULES, readImageInfo } from '@/lib/storage/imageInfo';
import { MAX_IMAGE_BYTES, MEDIA_URL_PREFIX, ensureDir, mediaDir, mediaPath } from '@/lib/storage/paths';
import { MAX_SCREENSHOT_WIDTH, MAX_THUMB_WIDTH, processImage } from '@/lib/storage/processImage';
import { addScreenshot, countScreenshots, getThemeRef, setThumbnail } from '@/services/admin/themeAdmin';

export const dynamic = 'force-dynamic';
const MAX_SCREENSHOTS = 12;

/**
 * POST /api/admin/themes/:id/images  (multipart: kind=thumbnail|screenshot, file, alt)
 * Validates type by magic bytes (PNG, JPEG, WebP), size and pixel dimensions,
 * stores the image under a random name outside public/ and records it.
 */
export async function POST(request, { params }) {
  const auth = await authorizeApiRequest(request);
  if (auth.response) return auth.response;

  const id = Number.parseInt((await params).id, 10);
  const theme = Number.isInteger(id) && id > 0 ? await getThemeRef(id) : null;
  if (!theme) return jsonError(404, 'not_found', 'Theme not found.');

  const maxBytes = MAX_IMAGE_BYTES();
  const declared = Number(request.headers.get('content-length') || 0);
  if (declared > maxBytes + 64 * 1024) return jsonError(413, 'too_large', `Images must be ${Math.round(maxBytes / 1048576)} MB or smaller.`);

  let form;
  try {
    form = await request.formData();
  } catch {
    return jsonError(400, 'bad_request', 'Send the image as multipart form data.');
  }
  const kind = form.get('kind') === 'thumbnail' ? 'thumbnail' : form.get('kind') === 'screenshot' ? 'screenshot' : null;
  const file = form.get('file');
  const alt = String(form.get('alt') || '').trim().slice(0, 255) || (kind === 'thumbnail' ? `${theme.title} theme preview` : `${theme.title} screenshot`);
  if (!kind) return jsonError(400, 'bad_request', 'Choose thumbnail or screenshot.');
  if (!file || typeof file === 'string') return jsonError(400, 'bad_request', 'Choose an image file.');
  if (file.size > maxBytes) return jsonError(413, 'too_large', `Images must be ${Math.round(maxBytes / 1048576)} MB or smaller.`);
  if (kind === 'screenshot' && (await countScreenshots(id)) >= MAX_SCREENSHOTS) return jsonError(400, 'limit', `A theme can have up to ${MAX_SCREENSHOTS} screenshots.`);

  const buffer = Buffer.from(await file.arrayBuffer());
  const info = readImageInfo(buffer);
  if (!info) return jsonError(415, 'unsupported_type', 'Only PNG, JPEG and WebP images are accepted.');
  const { minWidth, minHeight, maxWidth, maxHeight } = IMAGE_RULES;
  if (info.width < minWidth || info.height < minHeight || info.width > maxWidth || info.height > maxHeight) {
    return jsonError(422, 'bad_dimensions', `Images must be between ${minWidth}×${minHeight} and ${maxWidth}×${maxHeight} pixels (this one is ${info.width}×${info.height}).`);
  }

  const processed = await processImage(buffer, { maxWidth: kind === 'thumbnail' ? MAX_THUMB_WIDTH : MAX_SCREENSHOT_WIDTH });
  const storageKey = randomUUID();
  const fileName = `${storageKey}.${processed.ext}`;
  await ensureDir(mediaDir());
  await writeFile(mediaPath(fileName), processed.buffer, { flag: 'wx' });
  const image = { src: `${MEDIA_URL_PREFIX}${fileName}`, alt, width: processed.width, height: processed.height, storageKey };

  if (kind === 'thumbnail') await setThumbnail(id, image);
  else await addScreenshot(id, image);

  revalidatePath('/', 'layout');
  return Response.json({ ok: true, image: { src: image.src, width: image.width, height: image.height } }, { status: 201, headers: NO_STORE });
}
