import { createHash, randomUUID } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { once } from 'node:events';
import { rename, unlink } from 'node:fs/promises';
import { revalidatePath } from 'next/cache';
import { authorizeApiRequest } from '@/lib/auth/session';
import { NO_STORE, jsonError } from '@/lib/http';
import { archiveDir, archivePath, ensureDir, maxArchiveBytes } from '@/lib/storage/paths';
import { getStorage } from '@/lib/storage/driver';
import { getThemeRef, recordArchive } from '@/services/admin/themeAdmin';

export const dynamic = 'force-dynamic';

const ZIP_MAGIC = Buffer.from([0x50, 0x4b, 0x03, 0x04]); // "PK\x03\x04"

class UploadError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function cleanName(raw) {
  let name = '';
  try {
    name = decodeURIComponent(raw || '');
  } catch {
    name = '';
  }
  name = name.split(/[\\/]/).pop().replace(/[^\w.\- ()]/g, '_').slice(0, 200);
  return name.toLowerCase().endsWith('.zip') ? name : 'theme.zip';
}

/**
 * PUT /api/admin/themes/:id/archive  — raw ZIP body (application/zip), X-File-Name header.
 * Streams to a random file in private storage (never under public/), enforcing the size
 * limit and ZIP magic bytes, records SHA-256 and marks the theme's file as available.
 * The response never includes the storage key or path.
 */
export async function PUT(request, { params }) {
  const auth = await authorizeApiRequest(request);
  if (auth.response) return auth.response;
  // Cloud storage: the browser uploads straight to the private bucket via …/archive/direct.
  if (getStorage().directUploads) return Response.json({ ok: false, mode: 'direct', message: 'Use the direct upload flow.' }, { status: 409, headers: NO_STORE });

  const id = Number.parseInt((await params).id, 10);
  const theme = Number.isInteger(id) && id > 0 ? await getThemeRef(id) : null;
  if (!theme) return jsonError(404, 'not_found', 'Theme not found.');

  const limit = maxArchiveBytes();
  const limitText = `${Math.round(limit / 1048576)} MB`;
  if (Number(request.headers.get('content-length') || 0) > limit) return jsonError(413, 'too_large', `Archives must be ${limitText} or smaller.`);
  if (!request.body) return jsonError(400, 'bad_request', 'Send the ZIP file as the request body.');

  await ensureDir(archiveDir());
  const storageKey = randomUUID();
  const finalPath = archivePath(storageKey);
  const tempPath = `${finalPath}.part`;
  const hash = createHash('sha256');
  const out = createWriteStream(tempPath, { flags: 'wx', mode: 0o600 });
  const outDone = new Promise((resolve, reject) => {
    out.on('finish', resolve);
    out.on('error', reject);
  });
  let size = 0;
  let head = Buffer.alloc(0);

  try {
    await once(out, 'ready'); // file exists before any cleanup can run
    const reader = request.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = Buffer.from(value);
      size += chunk.length;
      if (size > limit) {
        await reader.cancel();
        throw new UploadError(413, 'too_large', `Archives must be ${limitText} or smaller.`);
      }
      if (head.length < 4) {
        head = Buffer.concat([head, chunk.subarray(0, 4 - head.length)]);
        if (head.length >= 4 && !head.equals(ZIP_MAGIC)) {
          await reader.cancel();
          throw new UploadError(415, 'not_zip', 'This file is not a ZIP archive.');
        }
      }
      hash.update(chunk);
      if (!out.write(chunk)) await new Promise((resolve) => out.once('drain', resolve));
    }
    if (size < 22 || !head.equals(ZIP_MAGIC)) throw new UploadError(415, 'not_zip', 'This file is not a ZIP archive.');
    out.end();
    await outDone;
    await rename(tempPath, finalPath);

    const file = { storageKey, originalName: cleanName(request.headers.get('x-file-name')), sizeBytes: size, sha256: hash.digest('hex'), mime: 'application/zip' };
    await recordArchive(id, file, auth.admin.id);
    revalidatePath('/', 'layout');
    return Response.json({ ok: true, file: { originalName: file.originalName, sizeBytes: file.sizeBytes, sha256: file.sha256 } }, { status: 201, headers: NO_STORE });
  } catch (error) {
    if (!out.closed) {
      const closed = once(out, 'close').catch(() => {});
      out.destroy();
      await closed;
    }
    await unlink(tempPath).catch(() => {});
    await unlink(finalPath).catch(() => {});
    if (error instanceof UploadError) return jsonError(error.status, error.code, error.message);
    console.error(`[ThemeVault] Archive upload failed: ${error.message}`);
    return jsonError(500, 'upload_failed', 'The upload could not be saved. Please try again.');
  }
}
