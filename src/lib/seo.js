import { siteConfig } from '@/config/site';

export function absoluteUrl(path = '/') {
  if (typeof path === 'string' && /^https?:\/\//i.test(path)) return path;
  return `${siteConfig.url}${path.startsWith('/') ? path : `/${path}`}`;
}

/** 'YYYY-MM-DD' from a Date or date-like string (DB drivers return either). */
export function toIsoDay(value) {
  if (!value) return undefined;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? undefined : value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

/**
 * Builds per-page metadata with canonical URL, Open Graph and Twitter cards.
 * Page titles are combined with the site name through the root title template.
 */
export function buildMetadata({ title, absoluteTitle = false, description, keywords, path = '/', images, noIndex = false, type = 'website', publishedTime, modifiedTime }) {
  const url = absoluteUrl(path);
  const ogImages = images?.length ? images : undefined;

  const fullTitle = title ? (absoluteTitle ? title : `${title} | ${siteConfig.name}`) : siteConfig.seo.defaultTitle;

  return {
    ...(title && { title: absoluteTitle ? { absolute: title } : title }),
    description,
    ...(keywords?.length && { keywords }),
    alternates: { canonical: path },
    openGraph: {
      type,
      url,
      title: fullTitle,
      description,
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      ...(ogImages && { images: ogImages }),
      ...(type === 'article' && publishedTime && { publishedTime: toIsoDay(publishedTime) }),
      ...(type === 'article' && modifiedTime && { modifiedTime: toIsoDay(modifiedTime) }),
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      ...(ogImages && { images: ogImages.map((image) => image.url) }),
    },
    ...(noIndex && { robots: { index: false, follow: true } }),
  };
}
