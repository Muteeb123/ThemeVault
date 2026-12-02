/**
 * Seeds reference data (technologies, categories) from src/data, and — only with --demo —
 * the 24 bundled demo themes. Safe to re-run: rows are matched by slug and existing rows are
 * left untouched (INSERT … only when missing), so admin edits are never overwritten.
 * Usage: npm run db:seed              (technologies and categories only)
 *        npm run db:seed -- --demo    (also the demo theme catalog)
 */
import mysql from 'mysql2/promise';
import { dbConfig, loadEnv } from './lib/env.mjs';
import { technologies } from '../src/data/technologies.js';
import { categories } from '../src/data/categories.js';
import { themes } from '../src/data/themes.js';

loadEnv();
const referenceOnly = !process.argv.includes('--demo');
const connection = await mysql.createConnection(dbConfig());
const counts = { technologies: 0, categories: 0, themes: 0 };

async function insertIfMissing(table, slug, row) {
  const [existing] = await connection.query(`SELECT id FROM ${table} WHERE slug = ?`, [slug]);
  if (existing.length) return { id: existing[0].id, created: false };
  const [result] = await connection.query(`INSERT INTO ${table} SET ?`, [row]);
  return { id: result.insertId, created: true };
}

try {
  await connection.beginTransaction();

  for (const [index, item] of technologies.entries()) {
    const { created } = await insertIfMissing('technologies', item.slug, {
      slug: item.slug,
      name: item.name,
      icon: item.icon,
      summary: item.summary,
      description: item.description,
      file_format: item.fileFormat,
      related_slugs: JSON.stringify(item.relatedSlugs ?? []),
      sort_order: index,
    });
    if (created) counts.technologies += 1;
  }

  for (const [index, item] of categories.entries()) {
    const { created } = await insertIfMissing('categories', item.slug, {
      slug: item.slug,
      name: item.name,
      icon: item.icon,
      summary: item.summary,
      description: item.description,
      related_slugs: JSON.stringify(item.relatedSlugs ?? []),
      sort_order: index,
    });
    if (created) counts.categories += 1;
  }

  if (!referenceOnly) {
    const [techRows] = await connection.query('SELECT id, slug FROM technologies');
    const [catRows] = await connection.query('SELECT id, slug FROM categories');
    const techIds = new Map(techRows.map((row) => [row.slug, row.id]));
    const catIds = new Map(catRows.map((row) => [row.slug, row.id]));

    for (const theme of themes) {
      const { id, created } = await insertIfMissing('themes', theme.slug, {
        public_id: theme.id,
        slug: theme.slug,
        status: 'published',
        title: theme.title,
        short_description: theme.shortDescription,
        description: JSON.stringify(theme.description),
        technology_id: techIds.get(theme.technology),
        category_id: catIds.get(theme.category),
        version: theme.version,
        included_files: JSON.stringify(theme.includedFiles),
        installation: JSON.stringify(theme.installation),
        license_status: theme.license.status,
        license_name: theme.license.name,
        license_summary: theme.license.summary,
        license_redistribution: theme.license.redistribution,
        file_format: theme.file.format,
        is_featured: theme.isFeatured ? 1 : 0,
        is_trending: theme.isTrending ? 1 : 0,
        sample_downloads: theme.sampleDownloads,
        popularity_score: theme.popularityScore,
        thumbnail_src: theme.thumbnail.src,
        thumbnail_alt: theme.thumbnail.alt,
        thumbnail_width: theme.thumbnail.width,
        thumbnail_height: theme.thumbnail.height,
        file_available: 0,
        published_on: theme.createdAt,
        content_updated_on: theme.updatedAt,
      });
      if (!created) continue;
      counts.themes += 1;
      for (const [position, text] of theme.features.entries()) {
        await connection.query('INSERT INTO theme_features SET ?', [{ theme_id: id, position, text }]);
      }
      for (const [position, shot] of theme.screenshots.entries()) {
        await connection.query('INSERT INTO theme_screenshots SET ?', [{ theme_id: id, position, src: shot.src, alt: shot.alt, width: shot.width, height: shot.height }]);
      }
    }
  }

  await connection.commit();
  console.log(`Seed complete. Added ${counts.technologies} technologies, ${counts.categories} categories, ${counts.themes} themes (existing rows left unchanged).`);
} catch (error) {
  await connection.rollback();
  console.error(`Seed failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await connection.end();
}
