import { TaxonomyEditPage } from '@/components/admin/TaxonomyPages';

export const metadata = { title: 'New technology' };

export default function Page() {
  return <TaxonomyEditPage kind="technology" />;
}
