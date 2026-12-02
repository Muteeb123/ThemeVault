/**
 * Backs up and recompresses stored theme previews (thumbnails and screenshots).
 *
 *   npm run themes:optimize-media -- [--dry-run] [--quality=90] [--from=backups/media-themes-...]
 *
 * - Copies storage/media/themes to backups/media-themes-<timestamp> first (gitignored).
 * - --from reads originals from that folder (same UUID, any png/jpg/webp extension) so a
 *   previous WebP pass is not compressed again. Paths are resolved under the project root.
 * - Downscales screenshots wider than 1600px and thumbs wider than 800px; never upscales.
 * - Rewrites each file as WebP (default quality 90). Updates DB src/width/height via mysql2
 *   (same UUID, new extension). Deletes the previous file after a successful update
 *   when the path changes.
 */
import { cp, mkdir, unlink, writeFile, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { ROOT, dbConfig, loadEnv } from './lib/env.mjs';
import { IMAGE_QUALITY, MAX_SCREENSHOT_WIDTH, MAX_THUMB_WIDTH, processImage } from '../src/lib/storage/processImage.js';
import { MEDIA_URL_PREFIX, mediaDir, mediaPath, ensureDir } from '../src/lib/storage/paths.js';

loadEnv();
const args = process.argv.slice(2);
const DRY = args.includes('--dry-run');
const option = (name) => args.find((a) => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=');
const qualityArg = option('quality');
const quality = qualityArg ? Number(qualityArg) : IMAGE_QUALITY;
if (!Number.isFinite(quality) || quality < 1 || quality > 100) {
  console.error('Invalid --quality; use a number from 1 to 100.');
  process.exit(1);
}

function resolveUnderRoot(input) {
  const resolved = path.resolve(ROOT, input);
  const root = ROOT.endsWith(path.sep) ? ROOT : ROOT + path.sep;
  if (resolved !== ROOT && !resolved.startsWith(root)) {
    console.error(`--from must be inside the project: ${input}`);
    process.exit(1);
  }
  return resolved;
}

const fromInput = option('from');
const fromDir = fromInput ? resolveUnderRoot(fromInput) : null;
if (fromDir && !existsSync(fromDir)) {
  console.error(`--from directory not found: ${fromDir}`);
  process.exit(1);
}

function karachiStamp() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Karachi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date());
  const g = (type) => parts.find((part) => part.type === type).value;
  return `${g('year')}${g('month')}${g('day')}-${g('hour')}${g('minute')}${g('second')}`;
}

function fileFromSrc(src) {
  if (typeof src !== 'string' || !src.startsWith(MEDIA_URL_PREFIX)) return null;
  return src.slice(MEDIA_URL_PREFIX.length);
}

function sourcePath(uuid, currentPath) {
  if (fromDir) {
    for (const ext of ['png', 'jpg', 'jpeg', 'webp']) {
      const candidate = path.join(fromDir, `${uuid}.${ext}`);
      if (existsSync(candidate)) return candidate;
    }
    return null;
  }
  return existsSync(currentPath) ? currentPath : null;
}

const mb = (n) => `${(n / 1048576).toFixed(1)} MB`;
const avg = (n, c) => (c ? Math.round(n / c) : 0);

const dir = mediaDir();
if (!existsSync(dir)) {
  console.error(`Media directory not found: ${dir}`);
  process.exit(1);
}

const stamp = karachiStamp();
const backupDir = path.join(ROOT, 'backups', `media-themes-${stamp}`);
await mkdir(path.dirname(backupDir), { recursive: true });
if (!DRY) {
  await cp(dir, backupDir, { recursive: true });
  console.log(`Backup of current media: ${backupDir}`);
} else {
  console.log(`Dry run — would back up ${dir} to ${backupDir}`);
}
if (fromDir) console.log(`Reading originals from: ${fromDir} (quality ${quality})`);
else console.log(`Reading current media files (quality ${quality})`);

const db = await mysql.createConnection({ ...dbConfig(), multipleStatements: false });
const [thumbs] = await db.query(
  'SELECT id, slug, thumbnail_src AS src, thumbnail_width AS width, thumbnail_height AS height FROM themes WHERE thumbnail_src IS NOT NULL',
);
const [shots] = await db.query(
  'SELECT id, theme_id, src, width, height, storage_key FROM theme_screenshots',
);

const jobs = [
  ...thumbs.map((row) => ({ kind: 'thumbnail', maxWidth: MAX_THUMB_WIDTH, row })),
  ...shots.map((row) => ({ kind: 'screenshot', maxWidth: MAX_SCREENSHOT_WIDTH, row })),
];

let beforeBytes = 0;
let afterBytes = 0;
let converted = 0;
let skipped = 0;
let failed = 0;
const errors = [];

for (const job of jobs) {
  const fileName = fileFromSrc(job.row.src);
  if (!fileName) {
    skipped += 1;
    continue;
  }
  let currentPath;
  try {
    currentPath = mediaPath(fileName);
  } catch {
    skipped += 1;
    errors.push({ src: job.row.src, reason: 'invalid media file name' });
    continue;
  }

  const uuid = fileName.replace(/\.(png|jpe?g|webp)$/i, '');
  const readPath = sourcePath(uuid, currentPath);
  if (!readPath) {
    failed += 1;
    errors.push({ src: job.row.src, reason: fromDir ? 'original missing in --from directory' : 'file missing on disk' });
    continue;
  }

  const original = await readFile(readPath);
  beforeBytes += original.length;

  let processed;
  try {
    processed = await processImage(original, { maxWidth: job.maxWidth, quality });
  } catch (error) {
    failed += 1;
    errors.push({ src: job.row.src, reason: error.message });
    continue;
  }

  const nextName = `${uuid}.${processed.ext}`;
  const nextSrc = `${MEDIA_URL_PREFIX}${nextName}`;
  // When re-encoding from a --from original, always write so quality changes apply.
  const alreadyOptimal =
    !fromDir &&
    nextName === fileName &&
    processed.width === job.row.width &&
    processed.height === job.row.height &&
    processed.buffer.length >= original.length;

  if (alreadyOptimal) {
    afterBytes += original.length;
    skipped += 1;
    continue;
  }

  if (DRY) {
    afterBytes += processed.buffer.length;
    converted += 1;
    continue;
  }

  await ensureDir(dir);
  const nextPath = mediaPath(nextName);
  await writeFile(nextPath, processed.buffer);

  try {
    if (job.kind === 'thumbnail') {
      await db.query(
        'UPDATE themes SET thumbnail_src = ?, thumbnail_width = ?, thumbnail_height = ? WHERE id = ?',
        [nextSrc, processed.width, processed.height, job.row.id],
      );
    } else {
      await db.query(
        'UPDATE theme_screenshots SET src = ?, width = ?, height = ? WHERE id = ?',
        [nextSrc, processed.width, processed.height, job.row.id],
      );
    }
  } catch (error) {
    failed += 1;
    errors.push({ src: job.row.src, reason: `db update failed: ${error.message}` });
    afterBytes += original.length;
    if (nextName !== fileName) await unlink(nextPath).catch(() => {});
    continue;
  }

  if (nextName !== fileName && currentPath !== nextPath && existsSync(currentPath)) {
    await unlink(currentPath).catch(() => {});
  }
  afterBytes += processed.buffer.length;
  converted += 1;
}

await db.end();

const counted = converted + skipped;
console.log(
  `${DRY ? 'Dry run: would convert' : 'Converted'} ${converted} image(s), skipped ${skipped}, failed ${failed}. Size ${mb(beforeBytes)} → ${mb(afterBytes)} (avg ${avg(beforeBytes, counted)} → ${avg(afterBytes, counted)} bytes).`,
);
if (!DRY) console.log(`Backup of previous media: ${backupDir}`);
if (errors.length) {
  console.error(`Issues (${errors.length}):`);
  for (const item of errors.slice(0, 20)) console.error(`  ${item.src}: ${item.reason}`);
  if (failed) process.exitCode = 1;
}
