import { TaxonomyListPage } from '@/components/admin/TaxonomyPages';

export const metadata = { title: 'Technologies' };

export default function Page({ searchParams }) {
  return <TaxonomyListPage kind="technology" searchParams={searchParams} />;
}
