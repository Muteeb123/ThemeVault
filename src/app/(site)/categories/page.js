import PageHeader from '@/components/content/PageHeader';
import TaxonomyGrid from '@/components/home/TaxonomyGrid';
import styles from '@/components/content/TaxonomyIndex.module.css';
import { buildMetadata } from '@/lib/seo';
import { getCategories } from '@/services/themeService';

const DESCRIPTION = 'Free themes grouped by the kind of site they are built for.';

export const metadata = buildMetadata({ title: 'Theme Categories', description: DESCRIPTION, path: '/categories' });

export default async function CategoriesPage() {
  const categories = await getCategories();
  return (
    <div className={`container ${styles.page}`}>
      <PageHeader
        align="center"
        title="Theme categories"
        lead={DESCRIPTION}
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Categories' }]}
      />
      <TaxonomyGrid items={categories} basePath="/categories" headingLevel="h2" minWidth="220px" plain />
    </div>
  );
}
