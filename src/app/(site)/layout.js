import SiteChrome from '@/components/layout/SiteChrome';

// Catalog pages are cached and refreshed every 5 minutes; admin edits revalidate immediately.
export const revalidate = 300;

export default function SiteLayout({ children }) {
  return <SiteChrome>{children}</SiteChrome>;
}
