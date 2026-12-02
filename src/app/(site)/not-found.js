import NotFoundContent from '@/components/common/NotFoundContent';

export const metadata = {
  title: 'Page not found',
  robots: { index: false, follow: true },
};

/** notFound() inside public pages: the (site) layout already provides the header/footer. */
export default function NotFound() {
  return <NotFoundContent />;
}
