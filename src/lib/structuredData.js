import { siteConfig } from '@/config/site';
import { absoluteUrl } from '@/lib/seo';

export function websiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: siteConfig.name,
    description: siteConfig.description,
    url: siteConfig.url,
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${absoluteUrl('/themes')}?q={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function organizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: siteConfig.name,
    url: siteConfig.url,
    logo: absoluteUrl('/icon'),
  };
}

export function breadcrumbSchema(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.label,
      ...(item.href && { item: absoluteUrl(item.href) }),
    })),
  };
}

/**
 * Theme details as a CreativeWork, with SoftwareApplication as an additional type.
 * Deliberately not Product/Offer/Review — no invented ratings or reviews.
 */
export function themeSchema(theme) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    additionalType: 'https://schema.org/SoftwareApplication',
    name: theme.title,
    description: theme.shortDescription,
    url: absoluteUrl(`/themes/${theme.slug}`),
    image: theme.screenshots.map((shot) => absoluteUrl(shot.src)),
    version: theme.version,
    dateCreated: theme.createdAt,
    dateModified: theme.updatedAt,
    genre: theme.categoryName,
    keywords: [theme.technologyName, theme.categoryName, 'website theme', 'template'].join(', '),
    isAccessibleForFree: true,
    applicationCategory: 'WebApplication',
    publisher: { '@type': 'Organization', name: siteConfig.name, url: siteConfig.url },
  };
}

/** Generic ItemList for taxonomy indexes and similar listing pages. */
export function itemListSchema({ name, description, path, items }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    description,
    url: absoluteUrl(path),
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      url: absoluteUrl(item.href),
    })),
  };
}

export function collectionSchema({ name, description, path, themes }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name,
    description,
    url: absoluteUrl(path),
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: themes.length,
      itemListElement: themes.map((theme, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: absoluteUrl(`/themes/${theme.slug}`),
        name: theme.title,
      })),
    },
  };
}

export function faqSchema(faqs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
    })),
  };
}
