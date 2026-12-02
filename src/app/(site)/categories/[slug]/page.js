import { notFound } from 'next/navigation';
import TaxonomyLanding from '@/components/content/TaxonomyLanding';
import { buildCatalogHref, hasRefinements, parseCatalogParams } from '@/lib/catalogParams';
import { buildMetadata } from '@/lib/seo';
import { categorySeo } from '@/lib/seoContent';
import { getCategories, getCategoryBySlug, getRelatedItems, getTechnologies } from '@/services/themeService';

// Known slugs are prerendered; new ones render on demand and unknown slugs return a real 404.
export const dynamicParams = true;
export const revalidate = 300;

export async function generateStaticParams() {
  return (await getCategories()).map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({ params, searchParams }) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) return {};
  const query = parseCatalogParams(await searchParams);
  const basePath = `/categories/${slug}`;
  const refined = hasRefinements({ ...query, category: '' });
  const seo = categorySeo(category);
  return buildMetadata({
    title: `${seo.metaTitle}${query.page > 1 ? ` — Page ${query.page}` : ''}`,
    description: seo.metaDescription,
    keywords: seo.keywords,
    path: refined ? basePath : buildCatalogHref(basePath, {}, { page: query.page }),
    noIndex: refined,
  });
}

export default async function CategoryPage({ params, searchParams }) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();
  const query = { ...parseCatalogParams(await searchParams), category: '' };
  const [allCategories, technologies] = await Promise.all([getCategories(), getTechnologies()]);
  const related = await getRelatedItems(category, allCategories);

  return <TaxonomyLanding type="category" item={category} params={query} related={related} filterOptions={technologies} />;
}
