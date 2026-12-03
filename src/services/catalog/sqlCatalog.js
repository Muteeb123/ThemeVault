import 'server-only';
import { parseJson, query } from '@/lib/db';
import { siteConfig } from '@/config/site';
import { publicMediaSrc } from '@/lib/mediaUrl';

/**
 * MySQL catalog. Returns exactly the same public shapes as the Phase 1 seed catalog,
 * so pages and components are unchanged. Only `published` themes are public.
 */

const SORT_SQL = {
  latest: 't.published_on DESC, t.id ASC',
  downloads: 't.download_count DESC, t.popularity_score DESC, t.id ASC',
  popular: 't.popularity_score DESC, t.id ASC',
  'name-asc': 't.title ASC, t.id ASC',
  'name-desc': 't.title DESC, t.id ASC',
};

const THEME_SELECT = `
  SELECT t.*, c.slug AS category_slug, c.name AS category_name, g.slug AS technology_slug, g.name AS technology_name,
         (SELECT f.size_bytes FROM theme_files f WHERE f.theme_id = t.id AND f.is_current = 1 ORDER BY f.id DESC LIMIT 1) AS file_size
  FROM themes t
  JOIN categories c ON c.id = t.category_id
  JOIN technologies g ON g.id = t.technology_id`;

const PUBLISHED = "t.status = 'published'";

function escapeLike(value) {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

/** Loads features and screenshots for many themes with two queries. */
async function loadChildren(ids) {
  if (!ids.length) return { features: new Map(), screenshots: new Map() };
  const [featureRows, shotRows] = await Promise.all([
    query('SELECT theme_id, text FROM theme_features WHERE theme_id IN (?) ORDER BY theme_id, position, id', [ids]),
    query('SELECT theme_id, src, alt, width, height FROM theme_screenshots WHERE theme_id IN (?) ORDER BY theme_id, position, id', [ids]),
  ]);
  const group = (rows, map) => {
    const result = new Map();
    for (const row of rows) {
      if (!result.has(row.theme_id)) result.set(row.theme_id, []);
      result.get(row.theme_id).push(map(row));
    }
    return result;
  };
  return {
    features: group(featureRows, (row) => row.text),
    screenshots: group(shotRows, (row) => ({ src: publicMediaSrc(row.src), alt: row.alt, width: row.width, height: row.height })),
  };
}

function toPublicTheme(row, children) {
  const thumbnail = row.thumbnail_src
    ? { src: publicMediaSrc(row.thumbnail_src), alt: row.thumbnail_alt || `${row.title} preview`, width: row.thumbnail_width, height: row.thumbnail_height }
    : null;
  const screenshots = children.screenshots.get(row.id) ?? [];
  return {
    id: row.public_id,
    slug: row.slug,
    title: row.title,
    shortDescription: row.short_description,
    // Stored, hand-reviewed SEO copy (migration 005). Null for themes without it: seoContent.js then generates copy.
    seo: row.seo_title && row.seo_article
      ? { title: row.seo_title, description: row.seo_description, keywords: parseJson(row.seo_keywords, []), article: parseJson(row.seo_article, []), faqs: parseJson(row.seo_faqs, []) }
      : null,
    description: parseJson(row.description, []),
    category: row.category_slug,
    technology: row.technology_slug,
    thumbnail,
    // The gallery always needs one image: fall back to the thumbnail until screenshots are uploaded.
    screenshots: screenshots.length ? screenshots : thumbnail ? [thumbnail] : [],
    version: row.version,
    features: children.features.get(row.id) ?? [],
    includedFiles: parseJson(row.included_files, []),
    license: { status: row.license_status, name: row.license_name, summary: row.license_summary, redistribution: row.license_redistribution },
    installation: parseJson(row.installation, []),
    createdAt: row.published_on,
    updatedAt: row.content_updated_on,
    isFeatured: Boolean(row.is_featured),
    isTrending: Boolean(row.is_trending),
    downloads: Number(row.download_count ?? 0), // real, completed downloads
    popularityScore: row.popularity_score,
    file: { format: row.file_format, sizeBytes: row.file_available && row.file_size != null ? Number(row.file_size) : null },
    categoryName: row.category_name,
    technologyName: row.technology_name,
  };
}

async function hydrate(rows) {
  const children = await loadChildren(rows.map((row) => row.id));
  return rows.map((row) => toPublicTheme(row, children));
}

async function selectThemes(where = [], params = [], orderBy = SORT_SQL.latest, limit = null) {
  const clauses = [PUBLISHED, ...where];
  const sql = `${THEME_SELECT} WHERE ${clauses.join(' AND ')} ORDER BY ${orderBy}${limit ? ' LIMIT ?' : ''}`;
  return hydrate(await query(sql, limit ? [...params, limit] : params));
}

export async function getAllThemes() {
  return selectThemes();
}

export async function getThemeBySlug(slug) {
  const [theme] = await selectThemes(['t.slug = ?'], [slug], SORT_SQL.latest, 1);
  return theme ?? null;
}

export async function getThemeSlugs() {
  const rows = await query(`SELECT t.slug FROM themes t WHERE ${PUBLISHED} ORDER BY t.id`);
  return rows.map((row) => row.slug);
}

function searchClauses(text) {
  const words = String(text || '').toLowerCase().split(/\s+/).filter(Boolean).slice(0, 8);
  const where = [];
  const params = [];
  for (const word of words) {
    const like = `%${escapeLike(word)}%`;
    where.push(`(t.title LIKE ? OR t.short_description LIKE ? OR c.name LIKE ? OR g.name LIKE ?
      OR EXISTS (SELECT 1 FROM theme_features tf WHERE tf.theme_id = t.id AND tf.text LIKE ?))`);
    params.push(like, like, like, like, like);
  }
  return { where, params };
}

export async function queryThemes({ query: text = '', technology = '', category = '', sort = 'latest', page = 1, pageSize = siteConfig.catalog.pageSize } = {}) {
  const { where, params } = searchClauses(text);
  if (technology) {
    where.push('g.slug = ?');
    params.push(technology);
  }
  if (category) {
    where.push('c.slug = ?');
    params.push(category);
  }
  const clauses = [PUBLISHED, ...where].join(' AND ');
  const [{ total }] = await query(
    `SELECT COUNT(*) AS total FROM themes t JOIN categories c ON c.id = t.category_id JOIN technologies g ON g.id = t.technology_id WHERE ${clauses}`,
    params,
  );
  const totalPages = Math.max(1, Math.ceil(Number(total) / pageSize));
  const offset = (page - 1) * pageSize;
  const rows = await query(`${THEME_SELECT} WHERE ${clauses} ORDER BY ${SORT_SQL[sort] ?? SORT_SQL.latest} LIMIT ? OFFSET ?`, [...params, pageSize, offset]);
  return { items: await hydrate(rows), total: Number(total), page, pageSize, totalPages };
}

export async function getFeaturedThemes(limit = 6) {
  return selectThemes(['t.is_featured = 1'], [], SORT_SQL.popular, limit);
}

/** Trending themes; slugs in `deprioritizeSlugs` (e.g. already featured) are only used to fill the row. */
export async function getTrendingThemes(limit = 4, deprioritizeSlugs = []) {
  if (!deprioritizeSlugs.length) return selectThemes(['t.is_trending = 1'], [], SORT_SQL.popular, limit);
  return selectThemes(['t.is_trending = 1'], [deprioritizeSlugs], `(t.slug IN (?)) ASC, ${SORT_SQL.popular}`, limit);
}

export async function getLatestThemes(limit = 4) {
  return selectThemes([], [], SORT_SQL.latest, limit);
}

/** Only themes with at least one real download are ranked. */
export async function getMostDownloadedThemes(limit = 5) {
  return selectThemes(['t.download_count > 0'], [], SORT_SQL.downloads, limit);
}

/** Related themes: same category first, then same technology, ranked by popularity. */
export async function getRelatedThemes(theme, limit = 4) {
  const score = '(CASE WHEN c.slug = ? THEN 2 ELSE 0 END + CASE WHEN g.slug = ? THEN 1 ELSE 0 END)';
  const sql = `${THEME_SELECT} WHERE ${PUBLISHED} AND t.slug <> ? AND ${score} > 0 ORDER BY ${score} DESC, t.popularity_score DESC, t.id ASC LIMIT ?`;
  const rows = await query(sql, [theme.slug, theme.category, theme.technology, theme.category, theme.technology, limit]);
  return hydrate(rows);
}

function toTaxonomy(row, extra = {}) {
  return {
    slug: row.slug,
    name: row.name,
    icon: row.icon,
    summary: row.summary,
    description: row.description,
    ...extra,
    relatedSlugs: parseJson(row.related_slugs, []),
    themeCount: Number(row.theme_count ?? 0),
  };
}

async function listTaxonomy(table, foreignKey) {
  return query(
    `SELECT x.*, (SELECT COUNT(*) FROM themes t WHERE t.${foreignKey} = x.id AND ${PUBLISHED}) AS theme_count
     FROM ${table} x ORDER BY x.sort_order, x.name`,
  );
}

export async function getCategories() {
  return (await listTaxonomy('categories', 'category_id')).map((row) => toTaxonomy(row));
}

export async function getCategoryBySlug(slug) {
  return (await getCategories()).find((item) => item.slug === slug) ?? null;
}

export async function getTechnologies() {
  return (await listTaxonomy('technologies', 'technology_id')).map((row) => toTaxonomy(row, { fileFormat: row.file_format }));
}

export async function getTechnologyBySlug(slug) {
  return (await getTechnologies()).find((item) => item.slug === slug) ?? null;
}

export async function getRelatedItems(item, list) {
  return item.relatedSlugs.map((slug) => list.find((entry) => entry.slug === slug)).filter(Boolean);
}

/** Internal (server-only) lookup used by the download service. Never returns storage details. */
export async function getThemeFileStatus(slug) {
  const rows = await query(
    `SELECT t.file_available, EXISTS (SELECT 1 FROM theme_files f WHERE f.theme_id = t.id AND f.is_current = 1) AS has_file
     FROM themes t WHERE t.slug = ? AND ${PUBLISHED}`,
    [slug],
  );
  if (!rows.length) return { exists: false, isAvailable: false };
  return { exists: true, isAvailable: Boolean(rows[0].file_available && rows[0].has_file) };
}
