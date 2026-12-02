import { notFound } from 'next/navigation';
import TaxonomyLanding from '@/components/content/TaxonomyLanding';
import { buildCatalogHref, hasRefinements, parseCatalogParams } from '@/lib/catalogParams';
import { buildMetadata } from '@/lib/seo';
import { technologySeo } from '@/lib/seoContent';
import { getCategories, getRelatedItems, getTechnologies, getTechnologyBySlug } from '@/services/themeService';

// Known slugs are prerendered; new ones render on demand and unknown slugs return a real 404.
export const dynamicParams = true;
export const revalidate = 300;

export async function generateStaticParams() {
  return (await getTechnologies()).map((technology) => ({ slug: technology.slug }));
}

export async function generateMetadata({ params, searchParams }) {
  const { slug } = await params;
  const technology = await getTechnologyBySlug(slug);
  if (!technology) return {};
  const query = parseCatalogParams(await searchParams);
  const basePath = `/technologies/${slug}`;
  const refined = hasRefinements({ ...query, technology: '' });
  const seo = technologySeo(technology);
  return buildMetadata({
    title: `${seo.metaTitle}${query.page > 1 ? ` — Page ${query.page}` : ''}`,
    description: seo.metaDescription,
    keywords: seo.keywords,
    path: refined ? basePath : buildCatalogHref(basePath, {}, { page: query.page }),
    noIndex: refined,
  });
}

export default async function TechnologyPage({ params, searchParams }) {
  const { slug } = await params;
  const technology = await getTechnologyBySlug(slug);
  if (!technology) notFound();
  const query = { ...parseCatalogParams(await searchParams), technology: '' };
  const [allTechnologies, categories] = await Promise.all([getTechnologies(), getCategories()]);
  const related = await getRelatedItems(technology, allTechnologies);

  return <TaxonomyLanding type="technology" item={technology} params={query} related={related} filterOptions={categories} />;
}
