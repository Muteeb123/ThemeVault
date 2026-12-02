import NotFoundContent from '@/components/common/NotFoundContent';
import SiteChrome from '@/components/layout/SiteChrome';

export const metadata = {
  title: 'Page not found',
  robots: { index: false, follow: true },
};

/** Unmatched URLs: rendered in the bare root layout, so it adds the site header/footer itself. */
export default function NotFound() {
  return (
    <SiteChrome>
      <NotFoundContent />
    </SiteChrome>
  );
}
