import { TaxonomyEditPage } from '@/components/admin/TaxonomyPages';

export const metadata = { title: 'New category' };

export default function Page() {
  return <TaxonomyEditPage kind="category" />;
}
