import { TaxonomyListPage } from '@/components/admin/TaxonomyPages';

export const metadata = { title: 'Categories' };

export default function Page({ searchParams }) {
  return <TaxonomyListPage kind="category" searchParams={searchParams} />;
}
