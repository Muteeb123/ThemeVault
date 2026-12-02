/**
 * Removes the bundled demo themes (src/data/themes.js) from the database, together with their
 * features, screenshots, files, download tokens/events and ad sessions (foreign-key cascades) and
 * any uploaded media/archives. Optionally deletes the demo images in public/images/themes that no
 * database row references any more.
 *
 *   npm run themes:remove-demo                 (dry run: lists what would be removed)
 *   npm run themes:remove-demo -- --yes [--delete-images]
 *   npm run themes:remove-demo -- --yes --slugs=a,b   (remove specific themes instead of the demo set)
 * Back up the database first (see README).
 */
import { readdir, rm, unlink } from 'node:fs/promises';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { dbConfig, loadEnv } from './lib/env.mjs';
import { themes as demoThemes } from '../src/data/themes.js';

loadEnv();
const args = process.argv.slice(2);
const apply = args.includes('--yes');
const deleteImages = args.includes('--delete-images');
const slugsArg = args.find((a) => a.startsWith('--slugs='))?.slice(8);
const slugs = slugsArg ? slugsArg.split(',').map((s) => s.trim()).filter(Boolean) : demoThemes.map((t) => t.slug);
const ROOT = process.cwd();
const archiveDir = path.resolve(ROOT, process.env.PRIVATE_STORAGE_DIR || 'private/themes');
const mediaDir = path.resolve(ROOT, process.env.MEDIA_STORAGE_DIR || 'storage/media/themes');
const MEDIA_PREFIX = '/media/themes/';

const db = await mysql.createConnection(dbConfig());
try {
  const [rows] = slugs.length ? await db.query('SELECT id, slug, thumbnail_src FROM themes WHERE slug IN (?)', [slugs]) : [[]];
  const ids = rows.map((r) => r.id);
  const count = async (table) => (ids.length ? Number((await db.query(`SELECT COUNT(*) AS n FROM ${table} WHERE theme_id IN (?)`, [ids]))[0][0].n) : 0);
  const dependents = {};
  for (const table of ['theme_features', 'theme_screenshots', 'theme_files', 'download_tokens', 'download_events', 'ad_sessions']) dependents[table] = await count(table);
  console.log(`${apply ? '' : '[dry run] '}${rows.length} theme(s) matched: ${rows.map((r) => r.slug).join(', ') || '—'}`);
  console.log('Dependent rows:', JSON.stringify(dependents));
  if (apply && ids.length) {
    const [shots] = await db.query('SELECT src FROM theme_screenshots WHERE theme_id IN (?)', [ids]);
    const [files] = await db.query('SELECT storage_key FROM theme_files WHERE theme_id IN (?)', [ids]);
    await db.beginTransaction();
    await db.query('DELETE FROM themes WHERE id IN (?)', [ids]); // cascades to all dependent tables
    await db.commit();
    const media = [...rows.map((r) => r.thumbnail_src), ...shots.map((s) => s.src)].filter((src) => typeof src === 'string' && src.startsWith(MEDIA_PREFIX));
    await Promise.all([
      ...media.map((src) => unlink(path.join(mediaDir, path.basename(src))).catch(() => {})),
      ...files.map((f) => unlink(path.join(archiveDir, `${f.storage_key}.zip`)).catch(() => {})),
    ]);
    console.log(`Removed ${ids.length} theme(s), ${media.length} uploaded image(s), ${files.length} archive(s).`);
  }
  if (deleteImages) {
    const dir = path.resolve(ROOT, 'public/images/themes');
    const [refs] = await db.query("SELECT thumbnail_src AS src FROM themes WHERE thumbnail_src LIKE '/images/themes/%' UNION SELECT src FROM theme_screenshots WHERE src LIKE '/images/themes/%'");
    const referenced = new Set(refs.map((r) => r.src.split('/')[3]));
    const demoDirs = new Set(demoThemes.flatMap((t) => [t.thumbnail?.src, ...(t.screenshots || []).map((s) => s.src)]).filter(Boolean).map((src) => src.split('/')[3]));
    let removed = 0;
    for (const name of await readdir(dir).catch(() => [])) {
      if (!demoDirs.has(name) || referenced.has(name)) continue;
      if (apply) await rm(path.join(dir, name), { recursive: true, force: true });
      removed += 1;
    }
    console.log(`${apply ? 'Deleted' : 'Would delete'} ${removed} demo image folder(s) from public/images/themes (${referenced.size} still referenced, kept).`);
  }
} finally {
  await db.end();
}
