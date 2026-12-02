import 'server-only';
import { createHash } from 'node:crypto';
import { open, readFile, unlink, writeFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { ARCHIVE_KEY, MEDIA_FILE, archivePath, ensureDir, mediaDir, mediaPath } from './paths';

/**
 * Storage driver, selected by STORAGE_DRIVER:
 *   - "local" (default): theme ZIPs in PRIVATE_STORAGE_DIR, images in MEDIA_STORAGE_DIR (local disk).
 *   - "supabase": Supabase Storage via the server-side secret key (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY).
 *       ZIPs  → private bucket SUPABASE_ARCHIVE_BUCKET (default "theme-archives"); downloads use a
 *               60-second signed URL created only after the single-use token has been consumed.
 *       Media → public bucket SUPABASE_MEDIA_BUCKET (default "theme-media"), proxied by /media/themes/[file].
 *   - "r2": Cloudflare R2 (S3-compatible) via R2_ACCOUNT_ID + R2_ACCESS_KEY_ID + R2_SECRET_ACCESS_KEY.
 *       ZIPs  → private bucket R2_ARCHIVE_BUCKET; downloads use a 60-second presigned URL after token redeem.
 *       Media → bucket R2_MEDIA_BUCKET, public through R2_PUBLIC_MEDIA_URL (r2.dev or a custom domain).
 *               /media/themes/[file] redirects there when the public URL is set, otherwise proxies the object.
 * Storage keys and private bucket paths never reach the client except as a short-lived signed URL.
 */

const TYPES = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };
const PENDING = /^pending\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.zip$/;
const ZIP_MAGIC = Buffer.from([0x50, 0x4b, 0x03, 0x04]);

export class StorageNotFoundError extends Error {
  constructor(message = 'Stored file not found') {
    super(message);
    this.name = 'StorageNotFoundError';
    this.code = 'ENOENT';
  }
}

export function storageDriverName() {
  const name = String(process.env.STORAGE_DRIVER || 'local').trim().toLowerCase();
  if (name === 'supabase' || name === 'r2') return name;
  return 'local';
}

export const archiveBucket = () =>
  storageDriverName() === 'r2'
    ? process.env.R2_ARCHIVE_BUCKET || 'theme-archives'
    : process.env.SUPABASE_ARCHIVE_BUCKET || 'theme-archives';

export const mediaBucket = () =>
  storageDriverName() === 'r2'
    ? process.env.R2_MEDIA_BUCKET || 'theme-media'
    : process.env.SUPABASE_MEDIA_BUCKET || 'theme-media';

/** Public base URL for R2 media (no trailing slash), or empty when unset. */
export function publicMediaBase() {
  return String(process.env.R2_PUBLIC_MEDIA_URL || '').trim().replace(/\/$/, '');
}

/** Absolute public URL for a media file, or null when R2_PUBLIC_MEDIA_URL is not set. */
export function publicMediaUrl(fileName) {
  if (!MEDIA_FILE.test(fileName)) return null;
  const base = publicMediaBase();
  return base ? `${base}/${fileName}` : null;
}

/* ----------------------------- local disk ----------------------------- */

const localDriver = {
  name: 'local',
  directUploads: false,

  /** Returns { size, stream (web ReadableStream) } for streaming a ZIP to the client. */
  async openArchive(key) {
    let handle;
    try {
      handle = await open(archivePath(key), 'r');
    } catch (error) {
      if (error.code === 'ENOENT') throw new StorageNotFoundError();
      throw error;
    }
    try {
      const { size } = await handle.stat();
      return { size, stream: Readable.toWeb(handle.createReadStream()), close: () => handle.close().catch(() => {}) };
    } catch (error) {
      await handle.close().catch(() => {});
      throw error;
    }
  },

  async removeArchive(key) {
    try {
      await unlink(archivePath(key));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  },

  async putMedia(fileName, buffer) {
    await ensureDir(mediaDir());
    await writeFile(mediaPath(fileName), buffer, { flag: 'wx' });
  },

  async readMedia(fileName) {
    try {
      return await readFile(mediaPath(fileName));
    } catch (error) {
      if (error.code === 'ENOENT') throw new StorageNotFoundError();
      throw error;
    }
  },

  async removeMedia(fileName) {
    try {
      await unlink(mediaPath(fileName));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  },
};

/* ------------------------------ Supabase ------------------------------ */

let supabaseClientPromise;
async function supabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('STORAGE_DRIVER=supabase needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
  supabaseClientPromise ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }),
  );
  return supabaseClientPromise;
}

const isNotFound = (error) =>
  error?.name === 'NotFound' ||
  error?.name === 'NoSuchKey' ||
  error?.Code === 'NoSuchKey' ||
  error?.$metadata?.httpStatusCode === 404 ||
  /not.?found|does not exist|404|NoSuchKey/i.test(`${error?.message ?? ''} ${error?.statusCode ?? ''} ${error?.status ?? ''} ${error?.Code ?? ''}`);

function archiveObject(key) {
  if (!ARCHIVE_KEY.test(key)) throw new Error('Invalid storage key');
  return `${key}.zip`;
}

function mediaObject(fileName) {
  if (!MEDIA_FILE.test(fileName)) throw new Error('Invalid media file name');
  return fileName;
}

const supabaseDriver = {
  name: 'supabase',
  directUploads: true,

  /** Short-lived signed download URL; throws StorageNotFoundError when the object is missing. */
  async archiveDownloadUrl(key, downloadName, expiresIn = 60) {
    const client = await supabase();
    const { data, error } = await client.storage.from(archiveBucket()).createSignedUrl(archiveObject(key), expiresIn, { download: downloadName });
    if (error) {
      if (isNotFound(error)) throw new StorageNotFoundError();
      throw new Error(`Supabase signed URL failed: ${error.message}`);
    }
    return data.signedUrl;
  },

  /** Signed upload URL for the browser to PUT a ZIP straight to the private bucket (bypasses the 4.5 MB function body limit). */
  async createArchiveUpload(pendingKey) {
    const client = await supabase();
    const path = `pending/${pendingKey}.zip`;
    const { data, error } = await client.storage.from(archiveBucket()).createSignedUploadUrl(path);
    if (error) throw new Error(`Supabase signed upload failed: ${error.message}`);
    return { path, signedUrl: data.signedUrl, headers: { 'Content-Type': 'application/zip', 'x-upsert': 'false' } };
  },

  /**
   * Verifies an uploaded pending ZIP by streaming it once (size limit, ZIP magic, SHA-256),
   * then moves it to its final random key. Invalid uploads are deleted.
   */
  async finalizeArchiveUpload(pendingPath, finalKey, { maxBytes }) {
    if (!PENDING.test(pendingPath)) throw Object.assign(new Error('Invalid upload reference.'), { status: 400, code: 'bad_request' });
    const client = await supabase();
    const bucket = client.storage.from(archiveBucket());
    const { data, error } = await bucket.createSignedUrl(pendingPath, 120);
    if (error) {
      if (isNotFound(error)) throw Object.assign(new Error('The uploaded file was not found. Please upload it again.'), { status: 404, code: 'not_found' });
      throw new Error(`Supabase signed URL failed: ${error.message}`);
    }
    const response = await fetch(data.signedUrl);
    if (!response.ok || !response.body) throw new Error(`Could not read the uploaded file (HTTP ${response.status}).`);

    const checked = await hashZipStream(response.body, maxBytes);
    if (checked.failure) {
      await bucket.remove([pendingPath]).catch(() => {});
      throw Object.assign(new Error(checked.failure.message), checked.failure);
    }

    const { error: moveError } = await bucket.move(pendingPath, archiveObject(finalKey));
    if (moveError) throw new Error(`Supabase move failed: ${moveError.message}`);
    return { sizeBytes: checked.size, sha256: checked.sha256 };
  },

  async removeArchive(key) {
    const client = await supabase();
    const { error } = await client.storage.from(archiveBucket()).remove([archiveObject(key)]);
    if (error && !isNotFound(error)) throw new Error(`Supabase remove failed: ${error.message}`);
  },

  async putMedia(fileName, buffer) {
    const client = await supabase();
    const ext = MEDIA_FILE.exec(fileName)?.[2];
    const { error } = await client.storage
      .from(mediaBucket())
      .upload(mediaObject(fileName), buffer, { contentType: TYPES[ext] || 'application/octet-stream', cacheControl: '31536000', upsert: false });
    if (error) throw new Error(`Supabase media upload failed: ${error.message}`);
  },

  async readMedia(fileName) {
    const client = await supabase();
    const { data, error } = await client.storage.from(mediaBucket()).download(mediaObject(fileName));
    if (error) {
      if (isNotFound(error)) throw new StorageNotFoundError();
      throw new Error(`Supabase media read failed: ${error.message}`);
    }
    return Buffer.from(await data.arrayBuffer());
  },

  async removeMedia(fileName) {
    const client = await supabase();
    const { error } = await client.storage.from(mediaBucket()).remove([mediaObject(fileName)]);
    if (error && !isNotFound(error)) throw new Error(`Supabase remove failed: ${error.message}`);
  },
};

/* ----------------------------- Cloudflare R2 ----------------------------- */

let r2ClientPromise;
async function r2() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error('STORAGE_DRIVER=r2 needs R2_ACCOUNT_ID, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY.');
  }
  r2ClientPromise ??= import('@aws-sdk/client-s3').then(({ S3Client }) =>
    new S3Client({
      region: 'auto',
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId, secretAccessKey },
      // AWS SDK v3 default checksums are rejected by R2.
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
    }),
  );
  return r2ClientPromise;
}

async function hashZipStream(body, maxBytes) {
  const hash = createHash('sha256');
  let size = 0;
  let head = Buffer.alloc(0);
  let failure = null;
  const reader = typeof body.getReader === 'function' ? body.getReader() : Readable.toWeb(body).getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = Buffer.from(value);
    size += chunk.length;
    if (size > maxBytes) {
      failure = { status: 413, code: 'too_large', message: `Archives must be ${Math.round(maxBytes / 1048576)} MB or smaller.` };
      break;
    }
    if (head.length < 4) head = Buffer.concat([head, chunk.subarray(0, 4 - head.length)]);
    hash.update(chunk);
  }
  if (failure) await reader.cancel().catch(() => {});
  if (!failure && (size < 22 || !head.equals(ZIP_MAGIC))) failure = { status: 415, code: 'not_zip', message: 'This file is not a ZIP archive.' };
  return { size, sha256: failure ? null : hash.digest('hex'), failure };
}

const r2Driver = {
  name: 'r2',
  directUploads: true,
  mediaPublicUrl: publicMediaUrl,

  async archiveDownloadUrl(key, downloadName, expiresIn = 60) {
    const { GetObjectCommand, HeadObjectCommand } = await import('@aws-sdk/client-s3');
    const { getSignedUrl } = await import('@aws-sdk/s3-request-presigner');
    const client = await r2();
    const object = archiveObject(key);
    try {
      await client.send(new HeadObjectCommand({ Bucket: archiveBucket(), Key: object }));
    } catch (error) {
      if (isNotFound(error)) throw new StorageNotFoundError();
      throw new Error(`R2 signed URL failed: ${error.message}`);
    }
    return getSignedUrl(
      client,
      new GetObjectCommand({
        Bucket: archiveBucket(),
        Key: object,
        ResponseContentDisposition: `attachment; filename="${String(downloadName || 'theme.zip').replace(/"/g, '')}"`,
      }),
      { expiresIn },
    );
  },

  async createArchiveUpload(pendingKey) {
    const { PutObjectCommand } = await import('@aws-sdk/client-s3');
    const { getSignedUrl } = await import('@aws-sdk/s3-request-presigner');
    const client = await r2();
    const path = `pending/${pendingKey}.zip`;
    const signedUrl = await getSignedUrl(
      client,
      new PutObjectCommand({
        Bucket: archiveBucket(),
        Key: path,
        ContentType: 'application/zip',
      }),
      { expiresIn: 3600 },
    );
    return { path, signedUrl, headers: { 'Content-Type': 'application/zip' } };
  },

  async finalizeArchiveUpload(pendingPath, finalKey, { maxBytes }) {
    if (!PENDING.test(pendingPath)) throw Object.assign(new Error('Invalid upload reference.'), { status: 400, code: 'bad_request' });
    const { GetObjectCommand, CopyObjectCommand, DeleteObjectCommand } = await import('@aws-sdk/client-s3');
    const client = await r2();
    const bucket = archiveBucket();
    let body;
    try {
      const got = await client.send(new GetObjectCommand({ Bucket: bucket, Key: pendingPath }));
      body = got.Body;
    } catch (error) {
      if (isNotFound(error)) throw Object.assign(new Error('The uploaded file was not found. Please upload it again.'), { status: 404, code: 'not_found' });
      throw new Error(`R2 read failed: ${error.message}`);
    }
    if (!body) throw new Error('Could not read the uploaded file.');

    const checked = await hashZipStream(body, maxBytes);
    if (checked.failure) {
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: pendingPath })).catch(() => {});
      throw Object.assign(new Error(checked.failure.message), checked.failure);
    }

    const dest = archiveObject(finalKey);
    try {
      await client.send(
        new CopyObjectCommand({
          Bucket: bucket,
          CopySource: `${bucket}/${pendingPath}`,
          Key: dest,
          ContentType: 'application/zip',
          MetadataDirective: 'REPLACE',
        }),
      );
    } catch (error) {
      throw new Error(`R2 move failed: ${error.message}`);
    }
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: pendingPath })).catch(() => {});
    return { sizeBytes: checked.size, sha256: checked.sha256 };
  },

  async removeArchive(key) {
    const { DeleteObjectCommand } = await import('@aws-sdk/client-s3');
    const client = await r2();
    try {
      await client.send(new DeleteObjectCommand({ Bucket: archiveBucket(), Key: archiveObject(key) }));
    } catch (error) {
      if (!isNotFound(error)) throw new Error(`R2 remove failed: ${error.message}`);
    }
  },

  async putMedia(fileName, buffer) {
    const { PutObjectCommand } = await import('@aws-sdk/client-s3');
    const client = await r2();
    const ext = MEDIA_FILE.exec(fileName)?.[2];
    await client.send(
      new PutObjectCommand({
        Bucket: mediaBucket(),
        Key: mediaObject(fileName),
        Body: buffer,
        ContentType: TYPES[ext] || 'application/octet-stream',
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    );
  },

  async readMedia(fileName) {
    const { GetObjectCommand } = await import('@aws-sdk/client-s3');
    const client = await r2();
    try {
      const got = await client.send(new GetObjectCommand({ Bucket: mediaBucket(), Key: mediaObject(fileName) }));
      const bytes = await got.Body?.transformToByteArray();
      if (!bytes) throw new StorageNotFoundError();
      return Buffer.from(bytes);
    } catch (error) {
      if (isNotFound(error) || error instanceof StorageNotFoundError) throw new StorageNotFoundError();
      throw new Error(`R2 media read failed: ${error.message}`);
    }
  },

  async removeMedia(fileName) {
    const { DeleteObjectCommand } = await import('@aws-sdk/client-s3');
    const client = await r2();
    try {
      await client.send(new DeleteObjectCommand({ Bucket: mediaBucket(), Key: mediaObject(fileName) }));
    } catch (error) {
      if (!isNotFound(error)) throw new Error(`R2 remove failed: ${error.message}`);
    }
  },
};

export function getStorage() {
  const name = storageDriverName();
  if (name === 'supabase') return supabaseDriver;
  if (name === 'r2') return r2Driver;
  return localDriver;
}
