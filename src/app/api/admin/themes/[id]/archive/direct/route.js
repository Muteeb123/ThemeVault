import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { authorizeApiRequest } from '@/lib/auth/session';
import { NO_STORE, jsonError } from '@/lib/http';
import { maxArchiveBytes } from '@/lib/storage/paths';
import { getStorage } from '@/lib/storage/driver';
import { getThemeRef, recordArchive } from '@/services/admin/themeAdmin';

export const dynamic = 'force-dynamic';
export const maxDuration = 300; // verifying a large ZIP streams it once from storage

function cleanName(raw) {
  const name = String(raw || '').split(/[\\/]/).pop().replace(/[^\w.\- ()]/g, '_').slice(0, 200);
  return name.toLowerCase().endsWith('.zip') ? name : 'theme.zip';
}

/**
 * POST /api/admin/themes/:id/archive/direct  (JSON)
 *   { action: "start" }                      → { mode: "direct", path, signedUrl, headers }  (Supabase or R2)
 *   { action: "complete", path, fileName }   → verifies size, ZIP signature and SHA-256 server-side,
 *                                              moves it to a random private key and records it.
 * With local storage it answers 409 { mode: "server" } and the browser uses PUT …/archive instead.
 */
export async function POST(request, { params }) {
  const auth = await authorizeApiRequest(request);
  if (auth.response) return auth.response;

  const storage = getStorage();
  if (!storage.directUploads) return Response.json({ ok: false, mode: 'server' }, { status: 409, headers: NO_STORE });

  const id = Number.parseInt((await params).id, 10);
  const theme = Number.isInteger(id) && id > 0 ? await getThemeRef(id) : null;
  if (!theme) return jsonError(404, 'not_found', 'Theme not found.');

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, 'bad_request', 'Send a JSON body.');
  }

  try {
    if (body?.action === 'start') {
      const upload = await storage.createArchiveUpload(randomUUID());
      return Response.json({ ok: true, mode: 'direct', path: upload.path, signedUrl: upload.signedUrl, headers: upload.headers || { 'Content-Type': 'application/zip' }, maxBytes: maxArchiveBytes() }, { headers: NO_STORE });
    }
    if (body?.action === 'complete') {
      const storageKey = randomUUID();
      const checked = await storage.finalizeArchiveUpload(String(body.path || ''), storageKey, { maxBytes: maxArchiveBytes() });
      const file = { storageKey, originalName: cleanName(body.fileName), sizeBytes: checked.sizeBytes, sha256: checked.sha256, mime: 'application/zip' };
      try {
        await recordArchive(id, file, auth.admin.id);
      } catch (error) {
        await storage.removeArchive(storageKey).catch(() => {});
        throw error;
      }
      revalidatePath('/', 'layout');
      return Response.json({ ok: true, file: { originalName: file.originalName, sizeBytes: file.sizeBytes, sha256: file.sha256 } }, { status: 201, headers: NO_STORE });
    }
    return jsonError(400, 'bad_request', 'Unknown action.');
  } catch (error) {
    if (error.status && error.code) return jsonError(error.status, error.code, error.message);
    console.error(`[ThemeVault] Direct archive upload failed: ${error.message}`);
    return jsonError(500, 'upload_failed', 'The upload could not be saved. Please try again.');
  }
}
