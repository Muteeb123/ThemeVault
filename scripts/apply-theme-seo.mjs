/**
 * Writes the stored SEO copy in data/seo/themes-seo.json into the themes table (seo_* columns).
 * Idempotent: matches themes by slug and only UPDATEs the five seo_* columns. Never inserts, deletes or
 * touches any other column. Rows whose stored copy already matches are skipped.
 *
 *   node scripts/apply-theme-seo.mjs --dry-run     # report only, no writes
 *   node scripts/apply-theme-seo.mjs               # apply
 *
 * Destination: DEST_DATABASE_URL or DATABASE_URL (Postgres) when set, otherwise the DB_CLIENT env
 * (local MySQL from .env.local). Never print the URL. Run `npm run db:migrate` first (005_theme_seo).
 */
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createDb } from '../src/lib/db/core.mjs';
import { loadEnv, ROOT } from './lib/env.mjs';

loadEnv();
const DRY = process.argv.includes('--dry-run');
const url = process.env.DEST_DATABASE_URL || process.env.DATABASE_URL;
const db = await createDb(
  url ? { DB_CLIENT: 'postgres', DATABASE_URL: url, DATABASE_SSL: process.env.DATABASE_SSL || 'require' } : process.env,
  { pool: false },
);
const file = JSON.parse(await readFile(resolve(ROOT, 'data', 'seo', 'themes-seo.json'), 'utf8'));
const norm = (value) => (value == null ? null : JSON.stringify(typeof value === 'string' ? JSON.parse(value) : value));

let updated = 0, same = 0, missing = 0;
try {
  for (const item of file.themes) {
    const problems = [];
    if (!item.seoTitle || item.seoTitle.length > 120) problems.push('seoTitle');
    if (!item.metaDescription || item.metaDescription.length > 255) problems.push('metaDescription');
    if (!Array.isArray(item.article) || !item.article.length) problems.push('article');
    if (!Array.isArray(item.faqs) || !item.faqs.length) problems.push('faqs');
    if (problems.length) throw new Error(`Invalid entry for ${item.slug}: ${problems.join(', ')}`);

    const [row] = await db.query('SELECT id, seo_title, seo_description, seo_keywords, seo_article, seo_faqs FROM themes WHERE slug = ?', [item.slug]);
    if (!row) { missing += 1; console.warn(`No theme with slug ${item.slug}`); continue; }
    const next = [item.seoTitle, item.metaDescription, JSON.stringify(item.keywords), JSON.stringify(item.article), JSON.stringify(item.faqs)];
    const current = [row.seo_title, row.seo_description, norm(row.seo_keywords), norm(row.seo_article), norm(row.seo_faqs)];
    if (next.every((value, index) => value === current[index])) { same += 1; continue; }
    if (!DRY) {
      await db.query(
        'UPDATE themes SET seo_title = ?, seo_description = ?, seo_keywords = ?, seo_article = ?, seo_faqs = ? WHERE id = ?',
        [...next, row.id],
      );
    }
    updated += 1;
  }
} finally {
  await db.close();
}
console.log(`${DRY ? '[dry-run] would update' : 'Updated'} ${updated}; unchanged ${same}; missing ${missing}; total in file ${file.themes.length}.`);
