import { siteConfig } from '@/config/site';
import { brandColors } from '@/config/brandColors';
import { fontVariables } from '@/lib/fonts';
import '@/styles/tokens.css';
import '@/styles/globals.css';

export const metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: siteConfig.seo.defaultTitle, template: siteConfig.seo.titleTemplate },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  keywords: siteConfig.seo.keywords,
  alternates: { canonical: '/' },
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
