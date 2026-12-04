import { siteConfig } from '@/config/site';
import { brandColors } from '@/config/brandColors';
import { fontVariables } from '@/lib/fonts';
import '@/styles/tokens.css';
import '@/styles/globals.css';

const verification = {
  ...((process.env.GOOGLE_SITE_VERIFICATION || siteConfig.seo.googleSiteVerification) && {
    google: process.env.GOOGLE_SITE_VERIFICATION || siteConfig.seo.googleSiteVerification,
  }),
  ...(process.env.YANDEX_VERIFICATION && { yandex: process.env.YANDEX_VERIFICATION }),
  ...(process.env.BING_SITE_VERIFICATION && { other: { 'msvalidate.01': process.env.BING_SITE_VERIFICATION } }),
};

export const metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: siteConfig.seo.defaultTitle, template: siteConfig.seo.titleTemplate },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  keywords: siteConfig.seo.keywords,
  alternates: { canonical: '/' },
  category: 'technology',
  creator: siteConfig.name,
  publisher: siteConfig.name,
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
  },
  ...(Object.keys(verification).length && { verification }),
  openGraph: {
    type: 'website',
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    url: siteConfig.url,
    title: siteConfig.seo.defaultTitle,
    description: siteConfig.description,
  },
  twitter: {
    card: 'summary_large_image',
    title: siteConfig.seo.defaultTitle,
    description: siteConfig.description,
    ...(siteConfig.seo.twitterHandle && { site: siteConfig.seo.twitterHandle }),
  },
  formatDetection: { telephone: false, email: false, address: false },
  // Monetag site ownership verification: renders <meta name="monetag" content="..."> in <head>.
  other: { monetag: '076963766318bd54df9cb172194b16e7' },
};

export const viewport = {
  themeColor: brandColors.heroBg,
  colorScheme: 'light',
};

export default function RootLayout({ children }) {
  return (
    <html lang={siteConfig.language} data-theme="light" className={fontVariables}>
      <body>{children}</body>
    </html>
  );
}
