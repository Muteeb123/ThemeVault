/**
 * Seed catalog: the bundled demo data in src/data, queried in memory.
 * Used only in development when no database is configured (see themeService.js).
 */
import { themes } from '@/data/themes';
import { categories } from '@/data/categories';
import { technologies } from '@/data/technologies';
import { siteConfig } from '@/config/site';

const categoryMap = new Map(categories.map((item) => [item.slug, item]));
const technologyMap = new Map(technologies.map((item) => [item.slug, item]));

const sorters = {
  latest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  downloads: (a, b) => b.popularityScore - a.popularityScore, // no real downloads in seed mode
  popular: (a, b) => b.popularityScore - a.popularityScore,
  'name-asc': (a, b) => a.title.localeCompare(b.title),
  'name-desc': (a, b) => b.title.localeCompare(a.title),
};

/** Public projection: attaches category/technology names and strips file internals. */
function toPublicTheme(theme) {
  const { file, sampleDownloads, ...rest } = theme;
  return {
    ...rest,
    downloads: 0, // seed mode has no recorded downloads
    file: { format: file.format, sizeBytes: file.sizeBytes },
    categoryName: categoryMap.get(theme.category)?.name ?? theme.category,
    technologyName: technologyMap.get(theme.technology)?.name ?? theme.technology,
  };
}

function matchesQuery(theme, query) {
  if (!query) return true;
  const needle = query.toLowerCase();
  const haystack = [
    theme.title,
    theme.shortDescription,
    categoryMap.get(theme.category)?.name,
    technologyMap.get(theme.technology)?.name,
    ...theme.features,
  ]
    .join(' ')
    .toLowerCase();
  return needle.split(/\s+/).every((word) => haystack.includes(word));
}

export async function getAllThemes() {
  return themes.map(toPublicTheme);
}

export async function getThemeBySlug(slug) {
  const theme = themes.find((item) => item.slug === slug);
  return theme ? toPublicTheme(theme) : null;
}

export async function getThemeSlugs() {
  return themes.map((theme) => theme.slug);
}

/**
 * Filters, sorts and paginates the catalog.
 * @returns {{ items, total, page, pageSize, totalPages }}
 */
export async function queryThemes({ query = '', technology = '', category = '', sort = 'latest', page = 1, pageSize = siteConfig.catalog.pageSize } = {}) {
  const filtered = themes
    .filter((theme) => (!technology || theme.technology === technology) && (!category || theme.category === category) && matchesQuery(theme, query))
    .sort(sorters[sort] ?? sorters.latest);

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = (page - 1) * pageSize;

  return {
    items: filtered.slice(start, start + pageSize).map(toPublicTheme),
    total,
    page,
    pageSize,
    totalPages,
  };
}

async function selectThemes(predicate, sorter, limit) {
  return themes.filter(predicate).sort(sorter).slice(0, limit).map(toPublicTheme);
}

export async function getFeaturedThemes(limit = 6) {
  return selectThemes((theme) => theme.isFeatured, sorters.popular, limit);
}

/** Trending themes; slugs in `deprioritizeSlugs` (e.g. already featured) are only used to fill the row. */
export async function getTrendingThemes(limit = 4, deprioritizeSlugs = []) {
  const isLater = (theme) => (deprioritizeSlugs.includes(theme.slug) ? 1 : 0);
  return selectThemes((theme) => theme.isTrending, (a, b) => isLater(a) - isLater(b) || sorters.popular(a, b), limit);
}

export async function getLatestThemes(limit = 4) {
  return selectThemes(() => true, sorters.latest, limit);
}

export async function getMostDownloadedThemes() {
  return []; // no real downloads are recorded without a database
}

/** Related themes: same category first, then same technology, ranked by popularity. */
export async function getRelatedThemes(theme, limit = 4) {
  const score = (candidate) => (candidate.category === theme.category ? 2 : 0) + (candidate.technology === theme.technology ? 1 : 0);
  return themes
    .filter((candidate) => candidate.slug !== theme.slug && score(candidate) > 0)
    .sort((a, b) => score(b) - score(a) || b.popularityScore - a.popularityScore)
    .slice(0, limit)
    .map(toPublicTheme);
}

function withCounts(list, key) {
  return list.map((item) => ({ ...item, themeCount: themes.filter((theme) => theme[key] === item.slug).length }));
}

export async function getCategories() {
  return withCounts(categories, 'category');
}

export async function getCategoryBySlug(slug) {
  return (await getCategories()).find((item) => item.slug === slug) ?? null;
}

export async function getTechnologies() {
  return withCounts(technologies, 'technology');
}

export async function getTechnologyBySlug(slug) {
  return (await getTechnologies()).find((item) => item.slug === slug) ?? null;
}

export async function getRelatedItems(item, list) {
  return item.relatedSlugs.map((slug) => list.find((entry) => entry.slug === slug)).filter(Boolean);
}

/** Internal (server-only) lookup used by the download service. */
export async function getThemeFileStatus(slug) {
  const theme = themes.find((item) => item.slug === slug);
  return theme ? { exists: true, isAvailable: Boolean(theme.file.isAvailable) } : { exists: false, isAvailable: false };
}
