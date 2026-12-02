import { siteConfig } from '@/config/site';

export function absoluteUrl(path = '/') {
  if (typeof path === 'string' && /^https?:\/\//i.test(path)) return path;
  return `${siteConfig.url}${path.startsWith('/') ? path : `/${path}`}`;
}

/**
 * Builds per-page metadata with canonical URL, Open Graph and Twitter cards.
 * Page titles are combined with the site name through the root title template.
 */
export function buildMetadata({ title, description, path = '/', images, noIndex = false, type = 'website' }) {
  const url = absoluteUrl(path);
  const ogImages = images?.length ? images : undefined;

  return {
    ...(title && { title }),
    description,
    alternates: { canonical: path },
    openGraph: {
      type,
      url,
      title: title ? `${title} | ${siteConfig.name}` : siteConfig.seo.defaultTitle,
      description,
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      ...(ogImages && { images: ogImages }),
    },
    twitter: {
      card: 'summary_large_image',
      title: title ? `${title} | ${siteConfig.name}` : siteConfig.seo.defaultTitle,
      description,
      ...(ogImages && { images: ogImages.map((image) => image.url) }),
    },
    ...(noIndex && { robots: { index: false, follow: true } }),
  };
}
