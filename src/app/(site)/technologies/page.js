import PageHeader from '@/components/content/PageHeader';
import TaxonomyGrid from '@/components/home/TaxonomyGrid';
import styles from '@/components/content/TaxonomyIndex.module.css';
import JsonLd from '@/components/common/JsonLd';
import { buildMetadata } from '@/lib/seo';
import { itemListSchema } from '@/lib/structuredData';
import { getTechnologies } from '@/services/themeService';

const DESCRIPTION = 'Free themes grouped by the platform or framework they are built with.';

export const metadata = buildMetadata({ title: 'Themes by Technology', description: DESCRIPTION, path: '/technologies' });

export default async function TechnologiesPage() {
  const technologies = await getTechnologies();
  return (
    <div className={`container ${styles.page}`}>
      <PageHeader
        align="center"
        title="Technologies"
        lead={DESCRIPTION}
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Technologies' }]}
      />
      <TaxonomyGrid items={technologies} basePath="/technologies" headingLevel="h2" minWidth="220px" plain />
      <JsonLd
        data={itemListSchema({
          name: 'Themes by Technology',
          description: DESCRIPTION,
          path: '/technologies',
          items: technologies.map((technology) => ({ name: technology.name, href: `/technologies/${technology.slug}` })),
        })}
      />
    </div>
  );
}
