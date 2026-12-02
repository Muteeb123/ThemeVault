import Link from 'next/link';
import ContentPage from '@/components/content/ContentPage';
import { siteConfig } from '@/config/site';
import { buildMetadata } from '@/lib/seo';

export const metadata = buildMetadata({
  title: 'About Us',
  description: `Learn what ${siteConfig.name} is, how themes are curated and how free downloads are supported.`,
  path: '/about',
});

export default function AboutPage() {
  return (
    <ContentPage title={`About ${siteConfig.name}`} lead={`${siteConfig.name} is a free library of website themes and templates for developers, designers and small businesses.`}>
      <h2>What we do</h2>
      <p>
        We collect and present website themes across popular technologies — Shopify, WordPress, React, Next.js, Laravel, HTML/CSS and Bootstrap — with consistent details: screenshots, features, included files, installation steps and license terms.
      </p>
      <h2>Free for everyone</h2>
      <p>
        Every theme is free to download. To keep the library sustainable, downloads may be supported by a short, clearly labelled advertisement. There are no paid tiers, carts or checkouts.
      </p>
      <h2>Clear licensing</h2>
      <p>
        Each theme page lists its license and redistribution terms so you know exactly how a theme can be used. If you believe content infringes your rights, please read our <Link href="/dmca">Copyright &amp; DMCA policy</Link>.
      </p>
      <h2>Current status</h2>
      <p>
        The catalog is in preview: many listings are demonstration entries without a file yet. Download counts shown on the site are real, completed downloads only.
      </p>
    </ContentPage>
  );
}
