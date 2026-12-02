import AdSlot from '@/components/advertisements/AdSlot';
import CatalogView from '@/components/filters/CatalogView';
import PageHeader from '@/components/content/PageHeader';
import { buildCatalogHref, hasRefinements, parseCatalogParams } from '@/lib/catalogParams';
import JsonLd from '@/components/common/JsonLd';
import { buildMetadata } from '@/lib/seo';
import { catalogSeo } from '@/lib/seoContent';
import { collectionSchema } from '@/lib/structuredData';
import { getCategories, getTechnologies, queryThemes } from '@/services/themeService';

const LEAD = 'Every free theme and template in the library. Filter by technology or category, or sort by downloads.';

export async function generateMetadata({ searchParams }) {
  const params = parseCatalogParams(await searchParams);
  const pageSuffix = params.page > 1 ? ` — Page ${params.page}` : '';
  // Search/filter/sort combinations are noindex and canonicalize to the clean catalog page.
  const refined = hasRefinements(params);
  return buildMetadata({
    title: `${catalogSeo.metaTitle}${pageSuffix}`,
    description: catalogSeo.metaDescription,
    keywords: catalogSeo.keywords,
    path: refined ? '/themes' : buildCatalogHref('/themes', {}, { page: params.page }),
    noIndex: refined,
  });
}

export default async function ThemesPage({ searchParams }) {
  const params = parseCatalogParams(await searchParams);
  const [technologies, categories, catalog] = await Promise.all([getTechnologies(), getCategories(), queryThemes(params)]);

  return (
    <div className="container">
      <PageHeader title={catalogSeo.h1} lead={LEAD} breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Themes' }]} />
      <AdSlot placement="themes-top" />
      <CatalogView basePath="/themes" params={params} technologies={technologies} categories={categories} />
      <JsonLd data={collectionSchema({ name: catalogSeo.h1, description: catalogSeo.metaDescription, path: '/themes', themes: catalog.items })} />
    </div>
  );
}
