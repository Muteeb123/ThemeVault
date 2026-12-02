import { TaxonomyEditPage } from '@/components/admin/TaxonomyPages';

export const metadata = { title: 'Edit technology' };

export default async function Page({ params }) {
  const { id } = await params;
  return <TaxonomyEditPage kind="technology" id={id} />;
}
