import 'server-only';
import { parseJson, query } from '@/lib/db';

/** Categories and technologies CRUD. `kind` is 'category' | 'technology'. */
const TABLES = { category: { table: 'categories', fk: 'category_id' }, technology: { table: 'technologies', fk: 'technology_id' } };

function meta(kind) {
  const entry = TABLES[kind];
  if (!entry) throw new Error('Unknown taxonomy');
  return entry;
}

export async function listTaxonomy(kind) {
  const { table, fk } = meta(kind);
  const rows = await query(`SELECT x.*, (SELECT COUNT(*) FROM themes t WHERE t.${fk} = x.id) AS theme_count FROM ${table} x ORDER BY x.sort_order, x.name`);
  return rows.map((row) => ({ ...row, related_slugs: parseJson(row.related_slugs, []), theme_count: Number(row.theme_count) }));
}

export async function getTaxonomyItem(kind, id) {
  const { table } = meta(kind);
  const [row] = await query(`SELECT * FROM ${table} WHERE id = ?`, [id]);
  return row ? { ...row, related_slugs: parseJson(row.related_slugs, []) } : null;
}

export async function isTaxonomySlugTaken(kind, slug, exceptId = 0) {
  const { table } = meta(kind);
  return (await query(`SELECT id FROM ${table} WHERE slug = ? AND id <> ?`, [slug, exceptId])).length > 0;
}

function columns(kind, values) {
  const base = {
    slug: values.slug,
    name: values.name,
    icon: values.icon,
    summary: values.summary,
    description: values.description,
    related_slugs: JSON.stringify(values.relatedSlugs),
    sort_order: values.sortOrder,
  };
  return kind === 'technology' ? { ...base, file_format: values.fileFormat } : base;
}

export async function saveTaxonomyItem(kind, id, values) {
  const { table } = meta(kind);
  if (id) {
    const [old] = await query(`SELECT slug FROM ${table} WHERE id = ?`, [id]);
    await query(`UPDATE ${table} SET ? WHERE id = ?`, [columns(kind, values), id]);
    // Keep "related" links valid when a slug changes.
    if (old && old.slug !== values.slug) {
      const rows = await query(`SELECT id, related_slugs FROM ${table}`);
      for (const row of rows) {
        const related = parseJson(row.related_slugs, []);
        if (related.includes(old.slug)) {
          await query(`UPDATE ${table} SET related_slugs = ? WHERE id = ?`, [JSON.stringify(related.map((slug) => (slug === old.slug ? values.slug : slug))), row.id]);
        }
      }
    }
    return id;
  }
  const [result] = [await query(`INSERT INTO ${table} SET ?`, [columns(kind, values)])];
  return result.insertId;
}

/** Deletes an item unless themes still use it. Returns { ok } or { ok: false, code: 'in-use' | 'not-found' }. */
export async function deleteTaxonomyItem(kind, id) {
  const { table, fk } = meta(kind);
  const [{ total }] = await query(`SELECT COUNT(*) AS total FROM themes WHERE ${fk} = ?`, [id]);
  if (Number(total) > 0) return { ok: false, code: 'in-use' };
  const [row] = await query(`SELECT slug FROM ${table} WHERE id = ?`, [id]);
  if (!row) return { ok: false, code: 'not-found' };
  await query(`DELETE FROM ${table} WHERE id = ?`, [id]);
  const rows = await query(`SELECT id, related_slugs FROM ${table}`);
  for (const other of rows) {
    const related = parseJson(other.related_slugs, []);
    if (related.includes(row.slug)) await query(`UPDATE ${table} SET related_slugs = ? WHERE id = ?`, [JSON.stringify(related.filter((slug) => slug !== row.slug)), other.id]);
  }
  return { ok: true };
}
