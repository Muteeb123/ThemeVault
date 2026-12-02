import { TaxonomyEditPage } from '@/components/admin/TaxonomyPages';

export const metadata = { title: 'Edit category' };

export default async function Page({ params }) {
  const { id } = await params;
  return <TaxonomyEditPage kind="category" id={id} />;
}
