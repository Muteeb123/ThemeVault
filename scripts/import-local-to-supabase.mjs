/**
 * Copy the local MySQL catalog (themes, features, screenshots, files) into Supabase Postgres,
 * and optionally upload the matching media/archives to Cloudflare R2.
 *
 * Idempotent: matches technologies/categories/themes by slug, upserts rows, and replaces
 * child rows for a theme. Never truncates or drops tables.
 *
 * Usage (from the project root; never print secrets):
 *
 *   # DB rows only (default). Source = local MySQL from .env.local.
 *   # Destination = DEST_DATABASE_URL or DATABASE_URL (Supabase session or transaction pooler).
 *   DEST_DATABASE_URL='…' npm run catalog:copy-to-supabase -- --db-only
 *
 *   # After R2 credentials are in the environment (see docs/DEPLOY.md):
 *   DEST_DATABASE_URL='…' npm run catalog:copy-to-supabase -- --files
 *
 * --files uploads every local thumbnail, screenshot and ZIP to R2 under the same storage
 * keys already stored in the database. Archives use multipart (@aws-sdk/lib-storage).
 * Objects whose size already matches are skipped. This flag is a no-op until R2 env vars exist.
 *
 * File contents are never committed. This script may be committed later if a push is approved.
 */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { createDb } from '../src/lib/db/core.mjs';
import { loadEnv, ROOT } from './lib/env.mjs';

loadEnv();

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const DB_ONLY = flag('db-only') || !flag('files');
const WANT_FILES = flag('files');
const DRY = flag('dry-run');

const MEDIA_PREFIX = '/media/themes/';
const MEDIA_FILE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)$/;
const ARCHIVE_KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const TYPES = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };

function jsonValue(value) {
  if (value == null) return value;
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
}

function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function mediaDir() {
  return path.resolve(ROOT, process.env.MEDIA_STORAGE_DIR || 'storage/media/themes');
}

function archiveDir() {
  return path.resolve(ROOT, process.env.PRIVATE_STORAGE_DIR || 'private/themes');
}

function mediaLocalFromSrc(src) {
  if (typeof src !== 'string' || !src.startsWith(MEDIA_PREFIX)) return null;
  const fileName = src.slice(MEDIA_PREFIX.length);
  if (!MEDIA_FILE.test(fileName)) return null;
  return { fileName, file: path.join(mediaDir(), fileName) };
}

function r2EnvReady() {
  return Boolean(process.env.R2_ACCOUNT_ID && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY);
}

async function openSource() {
  const env = {
    DB_CLIENT: 'mysql',
    DB_HOST: process.env.DB_HOST,
    DB_PORT: process.env.DB_PORT,
    DB_USER: process.env.DB_USER,
    DB_PASSWORD: process.env.DB_PASSWORD,
    DB_NAME: process.env.DB_NAME,
  };
  if (!env.DB_HOST || !env.DB_USER || !env.DB_NAME) {
    console.error('Local MySQL is not configured. Set DB_HOST, DB_USER and DB_NAME in .env.local.');
    process.exit(1);
  }
  return createDb(env, { pool: false });
}

async function openDest() {
  const url = process.env.DEST_DATABASE_URL || process.env.DATABASE_URL;
  if (!url) {
    console.error('Set DEST_DATABASE_URL (or DATABASE_URL) to the Supabase pooler URL. Do not print it.');
    process.exit(1);
  }
  return createDb(
    { DB_CLIENT: 'postgres', DATABASE_URL: url, DATABASE_SSL: process.env.DATABASE_SSL || 'require' },
    { pool: false },
  );
}

async function mapBySlug(db, table) {
  const rows = await db.query(`SELECT id, slug FROM ${table} ORDER BY id`);
  return new Map(rows.map((row) => [row.slug, row]));
}

function referencePayload(table, row) {
  const payload = {
    slug: row.slug,
    name: row.name,
    icon: row.icon,
    summary: row.summary ?? '',
    description: row.description ?? '',
    related_slugs: jsonValue(row.related_slugs ?? []),
    sort_order: num(row.sort_order),
  };
  if (table === 'technologies') payload.file_format = row.file_format || 'ZIP';
  return payload;
}

async function upsertReference(dest, table, sourceRows) {
  const existing = await mapBySlug(dest, table);
  let added = 0;
  for (const row of sourceRows) {
    if (existing.has(row.slug)) continue;
    if (DRY) { added += 1; continue; }
    const header = await dest.query(`INSERT INTO ${table} SET ?`, [referencePayload(table, row)]);
    const id = header.insertId;
    existing.set(row.slug, { ...row, id });
    added += 1;
  }
  return { map: existing, added, total: existing.size };
}

function themePayload(row, technologyId, categoryId) {
  return {
    public_id: row.public_id,
    slug: row.slug,
    status: row.status,
    title: row.title,
    short_description: row.short_description,
    description: jsonValue(row.description),
    technology_id: technologyId,
    category_id: categoryId,
    version: row.version,
    included_files: jsonValue(row.included_files),
    installation: jsonValue(row.installation),
    license_status: row.license_status,
    license_name: row.license_name,
    license_summary: row.license_summary ?? '',
    license_redistribution: row.license_redistribution,
    file_format: row.file_format || 'ZIP',
    is_featured: num(row.is_featured),
    is_trending: num(row.is_trending),
    sample_downloads: num(row.sample_downloads),
    popularity_score: num(row.popularity_score),
    thumbnail_src: row.thumbnail_src,
    thumbnail_alt: row.thumbnail_alt,
    thumbnail_width: row.thumbnail_width,
    thumbnail_height: row.thumbnail_height,
    file_available: num(row.file_available),
    published_on: row.published_on,
    content_updated_on: row.content_updated_on,
    download_count: num(row.download_count),
  };
}

async function upsertTheme(dest, row, technologyId, categoryId) {
  const [existing] = await dest.query('SELECT id, public_id FROM themes WHERE slug = ?', [row.slug]);
  const payload = themePayload(row, technologyId, categoryId);
  if (DRY) return { id: existing?.id || null, action: existing ? 'update' : 'insert' };
  if (existing) {
    const { public_id, slug, ...rest } = payload;
    const sets = Object.keys(rest);
    await dest.query(`UPDATE themes SET ${sets.map((key) => `${key} = ?`).join(', ')} WHERE id = ?`, [
      ...sets.map((key) => rest[key]),
      existing.id,
    ]);
    return { id: existing.id, action: 'update' };
  }
  try {
    const header = await dest.query('INSERT INTO themes SET ?', [payload]);
    return { id: header.insertId, action: 'insert' };
  } catch (error) {
    if (!/uq_themes_public_id|duplicate key/i.test(error.message || '')) throw error;
    const { public_id, ...rest } = payload;
    const header = await dest.query('INSERT INTO themes SET ?', [rest]);
    return { id: header.insertId, action: 'insert' };
  }
}

async function replaceChildren(dest, themeId, { features, screenshots, files }) {
  if (DRY) return;
  await dest.query('DELETE FROM theme_features WHERE theme_id = ?', [themeId]);
  await dest.query('DELETE FROM theme_screenshots WHERE theme_id = ?', [themeId]);
  await dest.query('DELETE FROM theme_files WHERE theme_id = ?', [themeId]);
  for (const [position, text] of features.entries()) {
    await dest.query('INSERT INTO theme_features SET ?', [{ theme_id: themeId, position, text }]);
  }
  for (const shot of screenshots) {
    await dest.query('INSERT INTO theme_screenshots SET ?', [
      {
        theme_id: themeId,
        position: num(shot.position),
        src: shot.src,
        alt: shot.alt,
        width: num(shot.width),
        height: num(shot.height),
        storage_key: shot.storage_key,
        created_at: shot.created_at,
      },
    ]);
  }
  for (const file of files) {
    await dest.query('INSERT INTO theme_files SET ?', [
      {
        theme_id: themeId,
        storage_key: file.storage_key,
        original_name: file.original_name,
        size_bytes: num(file.size_bytes),
        sha256: file.sha256,
        mime: file.mime || 'application/zip',
        is_current: num(file.is_current, 1),
        uploaded_by: null,
        created_at: file.created_at,
      },
    ]);
  }
}

function createR2() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  if (!accountId || !accessKeyId || !secretAccessKey) return null;
  return import('@aws-sdk/client-s3').then(({ S3Client }) =>
    new S3Client({
      region: 'auto',
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId, secretAccessKey },
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
    }),
  );
}

async function objectSize(client, bucket, key) {
  const { HeadObjectCommand } = await import('@aws-sdk/client-s3');
  try {
    const got = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
    return Number(got.ContentLength || 0);
  } catch (error) {
    if (error?.name === 'NotFound' || error?.$metadata?.httpStatusCode === 404 || error?.Code === 'NoSuchKey') return null;
    throw error;
  }
}

async function putMediaFile(client, bucket, fileName, localPath) {
  const size = statSync(localPath).size;
  const existing = await objectSize(client, bucket, fileName);
  if (existing === size) return 'skipped';
  if (DRY) return 'upload';
  const { PutObjectCommand } = await import('@aws-sdk/client-s3');
  const ext = fileName.split('.').pop();
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: fileName,
      Body: await readFile(localPath),
      ContentType: TYPES[ext] || 'application/octet-stream',
      CacheControl: 'public, max-age=31536000, immutable',
    }),
  );
  return existing == null ? 'uploaded' : 'replaced';
}

async function putArchive(client, bucket, key, localPath) {
  const size = statSync(localPath).size;
  const objectKey = `${key}.zip`;
  const existing = await objectSize(client, bucket, objectKey);
  if (existing === size) return 'skipped';
  if (DRY) return 'upload';
  const { Upload } = await import('@aws-sdk/lib-storage');
  const upload = new Upload({
    client,
    params: {
      Bucket: bucket,
      Key: objectKey,
      Body: createReadStream(localPath),
      ContentType: 'application/zip',
    },
    queueSize: 4,
    partSize: 8 * 1048576,
  });
  await upload.done();
  return existing == null ? 'uploaded' : 'replaced';
}

async function copyRows(source, dest) {
  const techs = await source.query('SELECT * FROM technologies ORDER BY id');
  const cats = await source.query('SELECT * FROM categories ORDER BY id');
  const techRef = await upsertReference(dest, 'technologies', techs);
  const catRef = await upsertReference(dest, 'categories', cats);

  const themes = await source.query('SELECT * FROM themes ORDER BY id');
  const features = await source.query('SELECT * FROM theme_features ORDER BY theme_id, position, id');
  const shots = await source.query('SELECT * FROM theme_screenshots ORDER BY theme_id, position, id');
  const files = await source.query('SELECT * FROM theme_files ORDER BY theme_id, id');

  const featuresByTheme = new Map();
  for (const row of features) {
    const list = featuresByTheme.get(row.theme_id) || [];
    list.push(row.text);
    featuresByTheme.set(row.theme_id, list);
  }
  const shotsByTheme = new Map();
  for (const row of shots) {
    const list = shotsByTheme.get(row.theme_id) || [];
    list.push(row);
    shotsByTheme.set(row.theme_id, list);
  }
  const filesByTheme = new Map();
  for (const row of files) {
    const list = filesByTheme.get(row.theme_id) || [];
    list.push(row);
    filesByTheme.set(row.theme_id, list);
  }

  const summary = { inserted: 0, updated: 0, skipped: 0, errors: [] };
  for (const theme of themes) {
    const tech = techs.find((item) => item.id === theme.technology_id);
    const cat = cats.find((item) => item.id === theme.category_id);
    const technologyId = tech ? techRef.map.get(tech.slug)?.id : null;
    const categoryId = cat ? catRef.map.get(cat.slug)?.id : null;
    if (!technologyId || !categoryId) {
      summary.skipped += 1;
      summary.errors.push({ slug: theme.slug, error: 'missing technology or category slug on the destination' });
      continue;
    }
    try {
      const result = await upsertTheme(dest, theme, technologyId, categoryId);
      await replaceChildren(dest, result.id, {
        features: featuresByTheme.get(theme.id) || [],
        screenshots: shotsByTheme.get(theme.id) || [],
        files: filesByTheme.get(theme.id) || [],
      });
      if (result.action === 'insert') summary.inserted += 1;
      else summary.updated += 1;
    } catch (error) {
      summary.skipped += 1;
      summary.errors.push({ slug: theme.slug, error: error.message });
    }
  }
  return {
    technologies: { source: techs.length, added: techRef.added, dest: techRef.total },
    categories: { source: cats.length, added: catRef.added, dest: catRef.total },
    themes: { source: themes.length, ...summary },
    children: { features: features.length, screenshots: shots.length, files: files.length },
  };
}

async function copyFiles() {
  if (!WANT_FILES) return { ran: false, reason: 'pass --files to upload media and archives to R2' };
  if (!r2EnvReady()) {
    return {
      ran: false,
      reason: 'R2 credentials are not set. Need R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, plus optional R2_ARCHIVE_BUCKET, R2_MEDIA_BUCKET, R2_PUBLIC_MEDIA_URL.',
    };
  }
  const client = await createR2();
  const mediaBucket = process.env.R2_MEDIA_BUCKET || 'theme-media';
  const archiveBucket = process.env.R2_ARCHIVE_BUCKET || 'theme-archives';
  const source = await openSource();
  const themes = await source.query('SELECT id, slug, thumbnail_src FROM themes ORDER BY id');
  const shots = await source.query('SELECT theme_id, src, storage_key FROM theme_screenshots ORDER BY id');
  const files = await source.query('SELECT theme_id, storage_key, size_bytes, original_name FROM theme_files WHERE is_current = 1 ORDER BY id');
  await source.close();

  const mediaJobs = new Map();
  const addMedia = (src) => {
    const local = mediaLocalFromSrc(src);
    if (!local) return;
    if (!existsSync(local.file)) mediaJobs.set(local.fileName, { fileName: local.fileName, missing: true });
    else mediaJobs.set(local.fileName, { fileName: local.fileName, file: local.file, missing: false });
  };
  for (const theme of themes) addMedia(theme.thumbnail_src);
  for (const shot of shots) addMedia(shot.src);

  const media = { uploaded: 0, replaced: 0, skipped: 0, missing: 0, failed: [] };
  for (const job of mediaJobs.values()) {
    if (job.missing) { media.missing += 1; media.failed.push({ key: job.fileName, error: 'not on local disk' }); continue; }
    try {
      const result = await putMediaFile(client, mediaBucket, job.fileName, job.file);
      if (result === 'skipped') media.skipped += 1;
      else if (result === 'replaced') media.replaced += 1;
      else media.uploaded += 1;
    } catch (error) {
      media.failed.push({ key: job.fileName, error: error.message });
    }
  }

  const archives = { uploaded: 0, replaced: 0, skipped: 0, missing: 0, failed: [] };
  for (const file of files) {
    if (!ARCHIVE_KEY.test(file.storage_key)) {
      archives.failed.push({ slug: file.storage_key, error: 'invalid storage key' });
      continue;
    }
    const localPath = path.join(archiveDir(), `${file.storage_key}.zip`);
    if (!existsSync(localPath)) { archives.missing += 1; archives.failed.push({ key: file.storage_key, error: 'not on local disk' }); continue; }
    try {
      const result = await putArchive(client, archiveBucket, file.storage_key, localPath);
      if (result === 'skipped') archives.skipped += 1;
      else if (result === 'replaced') archives.replaced += 1;
      else archives.uploaded += 1;
    } catch (error) {
      archives.failed.push({ key: file.storage_key, error: error.message });
    }
  }
  return { ran: true, dryRun: DRY, media, archives };
}

const source = await openSource();
const dest = await openDest();
try {
  const rows = await copyRows(source, dest);
  console.log(JSON.stringify({ mode: DRY ? 'dry-run' : 'db', filesRequested: WANT_FILES, rows }, null, 2));
} finally {
  await source.close().catch(() => {});
  await dest.close().catch(() => {});
}

if (WANT_FILES) {
  const files = await copyFiles();
  console.log(JSON.stringify({ mode: DRY ? 'dry-run' : 'files', files }, null, 2));
  if (!files.ran) process.exitCode = 2;
}
