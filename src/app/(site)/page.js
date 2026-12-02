import { ButtonLink } from '@/components/common/Button';
import SectionHeader from '@/components/common/SectionHeader';
import DownloadSteps from '@/components/home/DownloadSteps';
import FaqList from '@/components/home/FaqList';
import Hero from '@/components/home/Hero';
import TaxonomyGrid from '@/components/home/TaxonomyGrid';
import RankedThemeList from '@/components/themes/RankedThemeList';
import JsonLd from '@/components/common/JsonLd';
import ThemeGrid from '@/components/themes/ThemeGrid';
import { siteConfig } from '@/config/site';
import { faqs } from '@/data/faqs';
import { buildMetadata } from '@/lib/seo';
import { faqSchema, organizationSchema, websiteSchema } from '@/lib/structuredData';
import {
  getAllThemes,
  getCategories,
  getFeaturedThemes,
  getLatestThemes,
  getMostDownloadedThemes,
  getTechnologies,
  getTrendingThemes,
} from '@/services/themeService';
import styles from './page.module.css';

export const metadata = buildMetadata({
  description: siteConfig.description,
  path: '/',
});

export default async function HomePage() {
  const featured = await getFeaturedThemes(10);
  const [allThemes, trending, latest, mostDownloaded, technologies, categories] = await Promise.all([
    getAllThemes(),
    // Prefer trending themes that are not already featured.
    getTrendingThemes(10, featured.map((theme) => theme.slug)),
    getLatestThemes(10),
    getMostDownloadedThemes(5),
    getTechnologies(),
    getCategories(),
  ]);

  return (
    <>
      <JsonLd data={[websiteSchema(), organizationSchema()]} />
      <Hero wall={[...featured, ...allThemes.filter((theme) => !theme.isFeatured)].slice(0, 12)} />

      <div className="container">
        <section className={styles.section} aria-labelledby="featured-heading">
          <SectionHeader id="featured-heading" title="Featured themes" description="Our pick of complete, well-documented themes." action={{ href: '/themes?sort=popular', label: 'View all' }} />
          <ThemeGrid themes={featured} priorityCount={0} />
        </section>

        <section className={styles.section} aria-labelledby="trending-heading">
          <SectionHeader id="trending-heading" title="Trending themes" action={{ href: '/themes?sort=popular', label: 'View all' }} />
          <ThemeGrid themes={trending} />
        </section>

        <section className={styles.section} aria-labelledby="latest-heading">
          <SectionHeader id="latest-heading" title="Latest themes" action={{ href: '/themes', label: 'View all' }} />
          <ThemeGrid themes={latest} />
        </section>

        <section className={styles.section} aria-labelledby="technologies-heading">
          <SectionHeader id="technologies-heading" title="By technology" action={{ href: '/technologies', label: 'All technologies' }} />
          <TaxonomyGrid items={technologies} basePath="/technologies" />
        </section>

        <div className={`${styles.section} ${styles.split}`}>
          <section aria-labelledby="categories-heading">
            <SectionHeader id="categories-heading" title="By category" action={{ href: '/categories', label: 'All categories' }} />
            <TaxonomyGrid items={categories} basePath="/categories" compact minWidth="190px" />
          </section>
          <section aria-labelledby="downloaded-heading">
            <SectionHeader id="downloaded-heading" title="Most downloaded" action={{ href: '/themes?sort=downloads', label: 'Full ranking' }} />
            {mostDownloaded.length ? (
              <RankedThemeList themes={mostDownloaded} />
            ) : (
              <p className={styles.note}>No downloads recorded yet. This ranking fills in from real downloads.</p>
            )}
          </section>
        </div>

        <section className={styles.section} aria-labelledby="process-heading">
          <SectionHeader id="process-heading" title="How free downloads work" description="Every file is delivered through a secure, single-use link." action={{ href: '/how-downloads-work', label: 'How downloads work' }} />
          <DownloadSteps />
        </section>

        <section className={styles.section} aria-labelledby="faq-heading">
          <SectionHeader id="faq-heading" title="Frequently asked questions" action={{ href: '/faq', label: 'All FAQs' }} />
          <FaqList faqs={faqs.slice(0, 5)} />
          <JsonLd data={faqSchema(faqs.slice(0, 5))} />
        </section>

        <section className={styles.cta} aria-labelledby="cta-heading">
          <div>
            <h2 id="cta-heading" className={styles.ctaTitle}>
              Looking for something specific?
            </h2>
            <p className={styles.ctaText}>All {allThemes.length} themes, filterable by technology and category.</p>
          </div>
          <ButtonLink href="/themes" size="large">
            Browse the catalog
          </ButtonLink>
        </section>
      </div>
    </>
  );
}
