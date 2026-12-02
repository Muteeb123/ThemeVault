import { absoluteUrl } from '@/lib/seo';

/**
 * Crawling hints only — robots.txt is NOT a security mechanism.
 * Private files live outside /public and download checks happen server-side.
 */
export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/admin/', '/api/', '/api/downloads/', '/download/', '/downloads/'],
      },
    ],
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}
