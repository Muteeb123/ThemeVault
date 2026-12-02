/**
 * Parsing and serialization of catalog URL query parameters.
 * Keeps search, filters, sorting and pagination synchronized with the URL.
 */

export const SORT_OPTIONS = [
  { value: 'latest', label: 'Latest' },
  { value: 'downloads', label: 'Most downloaded' },
  { value: 'popular', label: 'Popular' },
  { value: 'name-asc', label: 'Name A–Z' },
  { value: 'name-desc', label: 'Name Z–A' },
];

export const DEFAULT_SORT = 'latest';
const SORT_VALUES = new Set(SORT_OPTIONS.map((option) => option.value));

function firstValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

function cleanSlug(value) {
  const slug = firstValue(value);
  return typeof slug === 'string' && /^[a-z0-9-]{1,60}$/.test(slug) ? slug : '';
}

export function parseCatalogParams(searchParams = {}) {
  const rawQuery = firstValue(searchParams.q);
  const query = typeof rawQuery === 'string' ? rawQuery.trim().slice(0, 80) : '';
  const rawSort = firstValue(searchParams.sort);
  const sort = SORT_VALUES.has(rawSort) ? rawSort : DEFAULT_SORT;
  const page = Number.parseInt(firstValue(searchParams.page), 10);

  return {
    query,
    technology: cleanSlug(searchParams.technology),
    category: cleanSlug(searchParams.category),
    sort,
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

/** Builds a catalog URL, omitting default values for clean, canonical-friendly links. */
export function buildCatalogHref(basePath, params, overrides = {}) {
  const next = { ...params, ...overrides };
  // Changing anything other than the page resets pagination.
  if (!('page' in overrides)) next.page = 1;

  const search = new URLSearchParams();
  if (next.query) search.set('q', next.query);
  if (next.technology) search.set('technology', next.technology);
  if (next.category) search.set('category', next.category);
  if (next.sort && next.sort !== DEFAULT_SORT) search.set('sort', next.sort);
  if (next.page > 1) search.set('page', String(next.page));

  const qs = search.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

/** True when the URL carries search/filter/sort state that should not be indexed. */
export function hasRefinements(params) {
  return Boolean(params.query || params.technology || params.category || params.sort !== DEFAULT_SORT);
}
