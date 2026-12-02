import { absoluteUrl } from '@/lib/seo';
import { siteConfig } from '@/config/site';
import { getAllThemes, getCategories, getTechnologies, queryThemes } from '@/services/themeService';

const STATIC_PATHS = ['/', '/themes', '/categories', '/technologies', '/about', '/contact', '/faq', '/how-downloads-work', '/privacy-policy', '/terms', '/dmca'];

/** Public, indexable pages only (published themes) — API, download and admin routes are excluded. */
export const revalidate = 300;

export default async function sitemap() {
  const [themes, categories, technologies, catalog] = await Promise.all([getAllThemes(), getCategories(), getTechnologies(), queryThemes({ pageSize: siteConfig.catalog.pageSize })]);
  const latestUpdate = themes.reduce((max, theme) => (theme.updatedAt > max ? theme.updatedAt : max), '2026-01-01');

  const paginated = Array.from({ length: catalog.totalPages - 1 }, (_, index) => `/themes?page=${index + 2}`);

  return [
    ...STATIC_PATHS.map((path) => ({ url: absoluteUrl(path), lastModified: latestUpdate, changeFrequency: path === '/' || path === '/themes' ? 'daily' : 'monthly', priority: path === '/' ? 1 : 0.6 })),
    ...paginated.map((path) => ({ url: absoluteUrl(path), lastModified: latestUpdate, changeFrequency: 'daily', priority: 0.5 })),
    ...themes.map((theme) => ({
      url: absoluteUrl(`/themes/${theme.slug}`),
      lastModified: theme.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.8,
      images: theme.screenshots.map((shot) => absoluteUrl(shot.src)),
    })),
    ...categories.map((category) => ({ url: absoluteUrl(`/categories/${category.slug}`), lastModified: latestUpdate, changeFrequency: 'weekly', priority: 0.7 })),
    ...technologies.map((technology) => ({ url: absoluteUrl(`/technologies/${technology.slug}`), lastModified: latestUpdate, changeFrequency: 'weekly', priority: 0.7 })),
  ];
}
