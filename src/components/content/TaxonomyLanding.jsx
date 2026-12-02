import AdSlot from '@/components/advertisements/AdSlot';
import CatalogView from '@/components/filters/CatalogView';
import JsonLd from '@/components/common/JsonLd';
import Badge from '@/components/common/Badge';
import SectionHeader from '@/components/common/SectionHeader';
import TaxonomyGrid from '@/components/home/TaxonomyGrid';
import PageHeader from './PageHeader';
import SeoArticle from './SeoArticle';
import { categorySeo, technologySeo } from '@/lib/seoContent';
import { collectionSchema } from '@/lib/structuredData';
import { queryThemes } from '@/services/themeService';
import { pluralize } from '@/utils/format';
import styles from './TaxonomyLanding.module.css';

/**
 * Shared landing page for a category or technology.
 * type: 'category' | 'technology'
 */
export default async function TaxonomyLanding({ type, item, params, related, filterOptions }) {
  const isCategory = type === 'category';
  const basePath = `/${isCategory ? 'categories' : 'technologies'}/${item.slug}`;
  const fixed = { [type]: item.slug };
  const { items: allThemes } = await queryThemes({ ...fixed, pageSize: 100 });
  const seo = isCategory ? categorySeo(item, allThemes) : technologySeo(item, allThemes);
  // Long-form copy only on the first, unfiltered page (the indexable one) to avoid duplicate content.
  const showArticle = params.page <= 1 && !params.query && !params.technology && !params.category;

  return (
    <div className="container">
      <PageHeader
        title={seo.h1}
        lead={item.summary || item.description}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: isCategory ? 'Categories' : 'Technologies', href: isCategory ? '/categories' : '/technologies' },
          { label: item.name },
        ]}
      >
        <Badge>{pluralize(item.themeCount, 'theme')}</Badge>
        {item.fileFormat && <Badge>{item.fileFormat}</Badge>}
      </PageHeader>

      <AdSlot placement="taxonomy-top" />

      <CatalogView
        basePath={basePath}
        params={params}
        fixed={fixed}
        technologies={isCategory ? filterOptions : undefined}
        categories={isCategory ? undefined : filterOptions}
      />

      {showArticle && <SeoArticle id={`${type}-guide`} sections={seo.article} faqs={seo.faqs} />}

      <AdSlot placement="taxonomy-bottom" />

      {related.length > 0 && (
        <section className={styles.related} aria-labelledby="related-heading">
          <SectionHeader id="related-heading" title={isCategory ? 'Related categories' : 'Related technologies'} />
          <TaxonomyGrid items={related} basePath={isCategory ? '/categories' : '/technologies'} />
        </section>
      )}

      <JsonLd data={collectionSchema({ name: seo.h1, description: seo.metaDescription, path: basePath, themes: allThemes })} />
    </div>
  );
}
