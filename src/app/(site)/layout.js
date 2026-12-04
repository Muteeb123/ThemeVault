import SiteChrome from '@/components/layout/SiteChrome';
import { MONETAG_TAG } from '@/config/advertisements';
import { adsenseClientId } from '@/lib/adsense';

// Catalog pages are cached and refreshed every 5 minutes; admin edits revalidate immediately.
export const revalidate = 300;

const adsenseClient = adsenseClientId();

export const metadata = adsenseClient ? { other: { 'google-adsense-account': adsenseClient } } : {};

/**
 * The AdSense loader is always in the HTML of public pages (AdSense site verification needs it,
 * and it runs Auto ads). Manual ad units in the slots only render when /admin/ads turns them on.
 */
export default function SiteLayout({ children }) {
  const adsenseSrc = adsenseClient && `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClient}`;

  return (
    <>
      {/* Raw tag so AdSense site verification can see the client snippet in the HTML. /admin does not use this layout. */}
      {adsenseSrc && <script async src={adsenseSrc} crossOrigin="anonymous" />}
      {/* Monetag site tag (raw so Monetag's checker sees it in the HTML). Public pages only. */}
      {MONETAG_TAG.zone && <script src={MONETAG_TAG.src} data-zone={MONETAG_TAG.zone} async data-cfasync="false" />}
      <SiteChrome>{children}</SiteChrome>
    </>
  );
}
