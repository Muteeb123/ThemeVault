import SiteChrome from '@/components/layout/SiteChrome';
import { siteConfig } from '@/config/site';

// Catalog pages are cached and refreshed every 5 minutes; admin edits revalidate immediately.
export const revalidate = 300;

export const metadata = {
  other: {
    'google-adsense-account': siteConfig.adsenseClient,
  },
};

export default function SiteLayout({ children }) {
  const adsenseSrc = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${siteConfig.adsenseClient}`;

  return (
    <>
      {/* Raw tag so AdSense site verification can see the client snippet in the HTML. /admin does not use this layout. */}
      <script async src={adsenseSrc} crossOrigin="anonymous" />
      <SiteChrome>{children}</SiteChrome>
    </>
  );
}
