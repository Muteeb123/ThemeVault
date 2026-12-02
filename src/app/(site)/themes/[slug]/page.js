import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, FileText, Scale } from "lucide-react";
import AdSlot from "@/components/advertisements/AdSlot";
import Badge from "@/components/common/Badge";
import Breadcrumbs from "@/components/common/Breadcrumbs";
import JsonLd from "@/components/common/JsonLd";
import SectionHeader from "@/components/common/SectionHeader";
import SeoArticle from "@/components/content/SeoArticle";
import DownloadPanel from "@/components/downloads/DownloadPanel";
import ThemeGallery from "@/components/themes/ThemeGallery";
import ThemeGrid from "@/components/themes/ThemeGrid";
import ThemeTabs from "@/components/themes/ThemeTabs";
import { buildMetadata } from "@/lib/seo";
import { themeSchema } from "@/lib/structuredData";
import {
  themeArticle,
  themeFaqs,
  themeKeywords,
  themeMetaDescription,
  themeMetaTitle,
} from "@/lib/seoContent";
import {
  getRelatedThemes,
  getThemeBySlug,
  getThemeSlugs,
} from "@/services/themeService";
import styles from "./page.module.css";

// Known slugs are prerendered; new ones render on demand and unknown slugs return a real 404.
export const dynamicParams = true;
export const revalidate = 300;

export async function generateStaticParams() {
  return (await getThemeSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const theme = await getThemeBySlug(slug);
  if (!theme) return {};
  const shot = theme.screenshots[0];
  return buildMetadata({
    title: themeMetaTitle(theme),
    description: themeMetaDescription(theme),
    keywords: themeKeywords(theme),
    path: `/themes/${theme.slug}`,
    type: "article",
    publishedTime: theme.createdAt,
    modifiedTime: theme.updatedAt,
    images: shot
      ? [
          {
            url: shot.src,
            width: shot.width,
            height: shot.height,
            alt: shot.alt || `${theme.title} free ${theme.technologyName} theme preview`,
          },
        ]
      : [],
  });
}

/** Renders `inline code` segments from instruction strings. */
function InlineCode({ text }) {
  return text
    .split(/(`[^`]+`)/g)
    .map((part, index) =>
      part.startsWith("`") && part.endsWith("`") ? (
        <code key={index}>{part.slice(1, -1)}</code>
      ) : (
        part
      ),
    );
}

export default async function ThemeDetailPage({ params }) {
  const { slug } = await params;
  const theme = await getThemeBySlug(slug);
  if (!theme) notFound();
  const related = await getRelatedThemes(theme, 8);
  const faqs = themeFaqs(theme);

  return (
    <div className={styles.page}>
      <div className={styles.layout}>
        <div className={styles.intro}>
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Themes", href: "/themes" },
              {
                label: theme.categoryName,
                href: `/categories/${theme.category}`,
              },
              { label: theme.title },
            ]}
          />
          <header className={styles.header}>
            <h1 className={styles.title}>{theme.title}</h1>
            <div className={styles.badges}>
              <Badge variant="accent" href={`/technologies/${theme.technology}`}>
                {theme.technologyName}
              </Badge>
              <Badge variant="accent" href={`/categories/${theme.category}`}>
                {theme.categoryName}
              </Badge>
              {theme.version && <Badge variant="accent">v{theme.version}</Badge>}
            </div>
            {theme.shortDescription && (
              <p className={styles.lead}>{theme.shortDescription}</p>
            )}
          </header>
        </div>

        <div className={styles.preview}>
          <ThemeGallery screenshots={theme.screenshots} title={theme.title} />
        </div>

        <div className={styles.body}>
          <ThemeTabs
            tabs={[
              theme.description.length > 0 && {
                id: "description",
                label: "Description",
                content: (
                  <div className={styles.paragraphs}>
                    {theme.description.map((paragraph) => (
                      <p key={paragraph.slice(0, 24)}>{paragraph}</p>
                    ))}
                  </div>
                ),
              },
              theme.features.length > 0 && {
                id: "features",
                label: "Features",
                content: (
                  <ul className={styles.checklist}>
                    {theme.features.map((feature) => (
                      <li key={feature} className={styles.checkItem}>
                        <Check
                          size={16}
                          className={styles.checkIcon}
                          aria-hidden="true"
                        />
                        {feature}
                      </li>
                    ))}
                  </ul>
                ),
              },
              theme.includedFiles.length > 0 && {
                id: "files",
                label: "Files",
                content: (
                  <ul className={styles.checklist}>
                    {theme.includedFiles.map((file) => (
                      <li key={file} className={styles.checkItem}>
                        <FileText
                          size={16}
                          className={styles.fileIcon}
                          aria-hidden="true"
                        />
                        {file}
                      </li>
                    ))}
                  </ul>
                ),
              },
              theme.installation.length > 0 && {
                id: "installation",
                label: "Installation",
                content: (
                  <ol className={styles.steps}>
                    {theme.installation.map((step) => (
                      <li key={step} className={styles.stepItem}>
                        <InlineCode text={step} />
                      </li>
                    ))}
                  </ol>
                ),
              },
              {
                id: "license",
                label: "License",
                content: (
                  <div className={styles.license}>
                    <p className={styles.licenseName}>
                      <Scale size={18} aria-hidden="true" />
                      {theme.license.name}
                    </p>
                    <p className={styles.licenseText}>{theme.license.summary}</p>
                    <p className={styles.licenseText}>
                      {theme.license.redistribution}
                    </p>
                  </div>
                ),
              },
            ].filter(Boolean)}
          />
          <AdSlot placement="theme-in-content" />
          <SeoArticle id="about-theme" sections={themeArticle(theme)} faqs={faqs} faqTitle={`${theme.title} FAQ`} />
        </div>

        <aside className={styles.sidebar}>
          <DownloadPanel theme={theme} />
          <AdSlot placement="theme-detail" />
          <div className={styles.explore} aria-label="Explore more">
            <h2 className={styles.exploreTitle}>Explore more</h2>
            <div className={styles.tagList}>
              <Link
                href={`/technologies/${theme.technology}`}
                className={styles.exploreLink}
              >
                More {theme.technologyName} themes
              </Link>
              <Link
                href={`/categories/${theme.category}`}
                className={styles.exploreLink}
              >
                More {theme.categoryName}
              </Link>
              <Link href="/how-downloads-work" className={styles.exploreLink}>
                How downloads work
              </Link>
            </div>
          </div>
        </aside>
      </div>

      <AdSlot placement="theme-bottom" />

      {related.length > 0 && (
        <section className={styles.related} aria-labelledby="related-heading">
          <SectionHeader
            id="related-heading"
            title="Related themes"
            action={{
              href: `/categories/${theme.category}`,
              label: `More ${theme.categoryName}`,
            }}
          />
          <ThemeGrid themes={related} />
        </section>
      )}

      <JsonLd data={themeSchema(theme, { description: themeMetaDescription(theme), keywords: themeKeywords(theme) })} />
    </div>
  );
}
