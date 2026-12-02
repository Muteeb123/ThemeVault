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
      // AdSense's crawler reads page content to match ads; it must see every public page.
      { userAgent: 'Mediapartners-Google', allow: '/', disallow: ['/api/', '/admin', '/admin/'] },
    ],
    sitemap: absoluteUrl('/sitemap.xml'),
    host: absoluteUrl('/'),
  };
}
