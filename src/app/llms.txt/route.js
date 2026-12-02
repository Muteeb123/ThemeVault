import { siteConfig } from '@/config/site';
import { absoluteUrl } from '@/lib/seo';

/**
 * Machine-readable site summary at /llms.txt.
 * URLs follow NEXT_PUBLIC_SITE_URL (falling back to the production host).
 */
export const revalidate = 300;

export function GET() {
  const body = `# ${siteConfig.name}

> ${siteConfig.tagline}

${siteConfig.description}

Every theme is free to download. Downloads may be preceded by a short, clearly labelled advertisement. There are no paid tiers or checkouts.

## Key sections

- Home: ${absoluteUrl('/')}
- All themes: ${absoluteUrl('/themes')}
- Categories: ${absoluteUrl('/categories')}
- Technologies: ${absoluteUrl('/technologies')}
- How downloads work: ${absoluteUrl('/how-downloads-work')}
- FAQ: ${absoluteUrl('/faq')}
- About: ${absoluteUrl('/about')}
- Contact: ${absoluteUrl('/contact')}
- Privacy policy: ${absoluteUrl('/privacy-policy')}
- Terms: ${absoluteUrl('/terms')}
- Copyright & DMCA: ${absoluteUrl('/dmca')}

## Discovery

- Sitemap: ${absoluteUrl('/sitemap.xml')}
- Robots: ${absoluteUrl('/robots.txt')}
- Ads: ${absoluteUrl('/ads.txt')}
- Manifest: ${absoluteUrl('/manifest.webmanifest')}

## Notes

Theme detail pages live at ${absoluteUrl('/themes/{slug}')}. Category and technology landing pages live at ${absoluteUrl('/categories/{slug}')} and ${absoluteUrl('/technologies/{slug}')}. Admin, API and download-redeem routes are not public documentation.
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=300',
    },
  });
}
