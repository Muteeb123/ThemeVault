import { siteConfig } from '@/config/site';

/**
 * Search-optimised copy generated from each listing's own data (title, technology, category,
 * features, license, installation, files). Nothing here is stored: every theme, category and
 * technology — including ones added later in the admin — gets its SEO title, meta description,
 * keyword list, long-form "free download" article and FAQ (with FAQPage schema) automatically.
 *
 * Copy only states facts that come from the listing data or from how the site works
 * (free download, no account, secure link). It never invents ratings, download numbers or claims.
 */

/** How searchers name a product on each platform ("Shopify theme" vs "React template"). */
const TECH_NOUN = {
  shopify: { singular: 'theme', plural: 'themes' },
  wordpress: { singular: 'theme', plural: 'themes' },
  react: { singular: 'template', plural: 'templates' },
  nextjs: { singular: 'template', plural: 'templates' },
  laravel: { singular: 'template', plural: 'templates' },
  'html-css': { singular: 'template', plural: 'templates', label: 'HTML' },
  bootstrap: { singular: 'template', plural: 'templates' },
};

/** Short search phrase for each category ("admin dashboard", "real estate"). */
const CATEGORY_PHRASE = {
  'admin-dashboards': 'admin dashboard',
  ecommerce: 'ecommerce',
  'saas-startup': 'SaaS',
  portfolio: 'portfolio',
  'business-corporate': 'business',
  'restaurant-food': 'restaurant',
  'travel-hospitality': 'travel',
  education: 'education',
  'health-fitness': 'fitness',
  'blog-magazine': 'blog',
  'architecture-real-estate': 'real estate',
};

/** Platform-specific one-liners used in long-form copy. */
const TECH_INSTALL_HINT = {
  shopify: 'Upload the ZIP in Shopify admin under Online Store → Themes → Add theme → Upload zip file, then customise sections in the theme editor.',
  wordpress: 'Upload the ZIP in WordPress under Appearance → Themes → Add New → Upload Theme, activate it and adjust templates in the Site Editor.',
  react: 'Extract the ZIP, run npm install and npm run dev, then edit the components to match your project.',
  nextjs: 'Extract the ZIP, run npm install and npm run dev, then deploy to any host that supports Next.js.',
  laravel: 'Copy the Blade views and assets into your Laravel app, run npm install and build the assets with Vite.',
  'html-css': 'Extract the ZIP, open index.html in your browser, edit the content and upload the folder to any web host.',
  bootstrap: 'Extract the ZIP, open the HTML pages in your browser, customise the Bootstrap components and upload to any host.',
};

const TECH_WHY = {
  shopify: 'Shopify Online Store 2.0 themes let merchants rearrange sections and blocks from the theme editor without editing Liquid code.',
  wordpress: 'Block-ready WordPress themes work with the Site Editor, global styles and block patterns, so pages can be edited visually.',
  react: 'React templates are built from reusable components, which makes them quick to adapt for dashboards, SaaS products and landing pages.',
  nextjs: 'Next.js templates use server rendering and built-in metadata, which helps pages load fast and rank well in search engines.',
  laravel: 'Laravel templates ship Blade layouts and components that drop straight into a standard Laravel application.',
  'html-css': 'Static HTML/CSS templates have no build step and no dependencies, so they can be hosted anywhere, even on free static hosting.',
  bootstrap: 'Bootstrap templates use the familiar Bootstrap grid and components, so they are responsive out of the box and easy to customise.',
};

const capitalize = (text) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : text);
const titleCase = (text) => text.replace(/\b([a-z])/g, (char) => char.toUpperCase());
/** Lower-cases the first letter for mid-sentence use, but keeps acronyms like "KPI" or "SEO". */
const lowerFirst = (text) => (/^[A-Z][a-z]/.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text);
const stripCode = (text) => String(text).replace(/`/g, '');
const currentYear = () => new Date().getUTCFullYear();

/** Trims to `max` characters on a word boundary and closes with a full stop. */
export function clampText(text, max = 158) {
  const clean = String(text).replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const atWord = cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:—–-]+$/, '');
  return `${atWord}…`;
}

function joinList(items) {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
}

function isoDate(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(`${String(value).slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatLongDate(value) {
  const date = isoDate(value);
  return date ? date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }) : null;
}

export function techTerms(slug, name) {
  const noun = TECH_NOUN[slug] ?? { singular: 'theme', plural: 'themes' };
  return { name: noun.label ?? name, singular: noun.singular, plural: noun.plural };
}

export function categoryPhrase(slug, name) {
  return CATEGORY_PHRASE[slug] ?? String(name).split(/\s*[&/]\s*/)[0].toLowerCase();
}

/* ------------------------------------------------------------------ themes */

function themeTerms(theme) {
  const tech = techTerms(theme.technology, theme.technologyName);
  const category = categoryPhrase(theme.category, theme.categoryName);
  return {
    tech,
    category,
    // "Shopify ecommerce theme", "Next.js SaaS template"
    product: `${tech.name} ${category} ${tech.singular}`,
  };
}

function shortFeatures(theme, count = 3) {
  return theme.features.filter((feature) => feature.length <= 48).slice(0, count);
}

/** <title> text (the root template appends " | ThemeVault"). Picks the longest variant that fits ~60 chars. */
export function themeMetaTitle(theme) {
  if (theme.seo?.title) return theme.seo.title;
  const { tech, product } = themeTerms(theme);
  const candidates = [
    `${theme.title} – Free ${titleCase(product)} Download`,
    `${theme.title} – Free ${tech.name} ${capitalize(tech.singular)} Download`,
    `${theme.title} – Free ${tech.name} ${capitalize(tech.singular)}`,
    `${theme.title} Free Download`,
  ];
  return candidates.find((candidate) => candidate.length <= 60) ?? theme.title;
}

export function themeMetaDescription(theme) {
  if (theme.seo?.description) return theme.seo.description;
  const { product } = themeTerms(theme);
  const features = shortFeatures(theme, 2).map((feature) => lowerFirst(feature));
  const withFeatures = features.length ? ` with ${joinList(features)}` : '';
  return clampText(`Download ${theme.title} free — a ${product}${withFeatures}. No sign-up, clear license and step-by-step install guide.`);
}

export function themeKeywords(theme) {
  if (theme.seo?.keywords?.length) return theme.seo.keywords;
  const { tech, category, product } = themeTerms(theme);
  return [
    `${theme.title} free download`,
    `${theme.title} ${tech.name} ${tech.singular}`,
    `free ${product}`,
    `free ${tech.name} ${tech.plural}`,
    `${category} ${tech.singular} free download`,
    `free ${tech.name} ${category} ${tech.plural} download`,
    `download ${theme.title}`,
  ].map((keyword) => keyword.toLowerCase());
}

/** Long-form "about this free theme" copy: [{ heading, paragraphs: string[], list?: string[] }]. */
export function themeArticle(theme) {
  if (theme.seo?.article?.length) return theme.seo.article;
  const { tech, category, product } = themeTerms(theme);
  const features = theme.features.slice(0, 6);
  const sections = [];

  sections.push({
    heading: `${theme.title}: free ${product} download`,
    paragraphs: [
      `${theme.title} is a free ${product} you can download from ${siteConfig.name} without paying or creating an account. ${theme.shortDescription}`.trim(),
      features.length
        ? `Out of the box, ${theme.title} includes ${joinList(features.slice(0, 3).map((feature) => lowerFirst(feature)))}, giving you a complete starting point for a ${category} website on ${tech.name}.`
        : `It gives you a complete starting point for a ${category} website on ${tech.name}, so you can launch faster instead of designing every page from scratch.`,
    ],
  });

  sections.push({
    heading: `Who is ${theme.title} for?`,
    paragraphs: [
      `Choose ${theme.title} if you are building a ${category} site with ${tech.name} and want a clean, ready-made design you can customise. It works well for freelancers, agencies, startups and developers who need a free ${tech.name} ${tech.singular} for personal or client projects (always check the license below first).`,
      TECH_WHY[theme.technology] ?? '',
    ].filter(Boolean),
  });

  if (features.length) {
    sections.push({
      heading: `Key features of the ${theme.title} ${tech.singular}`,
      paragraphs: [],
      list: features,
    });
  }

  const meta = [
    theme.version && `version ${theme.version}`,
    theme.file?.format && `${theme.file.format} format`,
  ].filter(Boolean);
  sections.push({
    heading: `How to download and install ${theme.title} for free`,
    paragraphs: [
      `Click the Download button on this page to get ${theme.title}${meta.length ? ` (${joinList(meta)})` : ''}. The file is delivered through a private, single-use download link, so you always get the original package from ${siteConfig.name}.`,
      TECH_INSTALL_HINT[theme.technology] ?? 'Follow the installation steps in the Installation tab to set it up.',
    ],
  });

  if (theme.license?.name) {
    sections.push({
      heading: `${theme.title} license`,
      paragraphs: [`${theme.title} is released under the ${theme.license.name}. ${theme.license.summary}`.trim()],
    });
  }

  return sections;
}

/** Per-theme FAQ (rendered on the page and as FAQPage structured data). */
export function themeFaqs(theme) {
  if (theme.seo?.faqs?.length) return theme.seo.faqs.map((faq, index) => ({ id: `faq-${index + 1}`, ...faq }));
  const { tech, product } = themeTerms(theme);
  const faqs = [
    {
      id: 'faq-free',
      question: `Is ${theme.title} free to download?`,
      answer: `Yes. ${theme.title} is a free ${product} on ${siteConfig.name}. There is no payment and no sign-up — click Download to get the file through a secure, single-use link.`,
    },
  ];

  if (theme.license?.name) {
    faqs.push({
      id: 'faq-commercial',
      question: `Can I use ${theme.title} for commercial or client projects?`,
      answer: `${theme.title} uses the ${theme.license.name}. ${theme.license.summary} ${theme.license.redistribution ?? ''}`.trim(),
    });
  }

  faqs.push({
    id: 'faq-install',
    question: `How do I install the ${theme.title} ${tech.name} ${tech.singular}?`,
    answer: theme.installation.length
      ? theme.installation.map((step, index) => `${index + 1}. ${stripCode(step)}`).join(' ')
      : TECH_INSTALL_HINT[theme.technology] ?? 'Download the ZIP file and follow the instructions included in the package.',
  });

  if (theme.includedFiles.length) {
    faqs.push({
      id: 'faq-files',
      question: `What is included in the ${theme.title} download?`,
      answer: `The ${theme.file?.format || 'ZIP'} package includes: ${joinList(theme.includedFiles.map(stripCode))}.`,
    });
  }

  const updated = formatLongDate(theme.updatedAt);
  if (theme.version || updated) {
    faqs.push({
      id: 'faq-version',
      question: `What is the latest version of ${theme.title}?`,
      answer: `The current version is ${theme.version ? `v${theme.version}` : 'the one listed on this page'}${updated ? `, last updated on ${updated}` : ''}. The download button always delivers the latest uploaded file.`,
    });
  }

  return faqs;
}

/* ------------------------------------------------------- categories / tech */

function topThemeNames(themes, count = 5) {
  return themes.slice(0, count).map((theme) => theme.title);
}

export function technologySeo(technology, themes = []) {
  const tech = techTerms(technology.slug, technology.name);
  const count = technology.themeCount ?? themes.length;
  const year = currentYear();
  const nounsCap = capitalize(tech.plural);
  const top = topThemeNames(themes);

  return {
    metaTitle: `Free ${tech.name} ${nounsCap} Download (${year})`,
    h1: `Free ${tech.name} ${nounsCap} & Templates`,
    metaDescription: clampText(
      `Download ${count > 1 ? `${count} ` : ''}free ${tech.name} ${tech.plural} for ${year}. ${technology.summary} No sign-up, clear licenses and install guides.`,
    ),
    keywords: [
      `free ${tech.name} ${tech.plural}`,
      `free ${tech.name} ${tech.plural} download`,
      `${tech.name} ${tech.plural} free`,
      `best free ${tech.name} ${tech.plural} ${year}`,
      `${tech.name} ${tech.singular} free download`,
      `free ${tech.name} website ${tech.plural}`,
    ].map((keyword) => keyword.toLowerCase()),
    article: [
      {
        heading: `Download free ${tech.name} ${tech.plural}`,
        paragraphs: [
          `${siteConfig.name} collects ${count > 1 ? `${count} ` : ''}free ${tech.name} ${tech.plural} you can download without paying or signing up. ${technology.description ?? ''}`.trim(),
          top.length ? `Popular picks include ${joinList(top)}.` : '',
        ].filter(Boolean),
      },
      {
        heading: `Why use a free ${tech.name} ${tech.singular}?`,
        paragraphs: [
          `${TECH_WHY[technology.slug] ?? `A ready-made ${tech.name} ${tech.singular} saves days of design and front-end work.`} Starting from a finished ${tech.singular} means you can focus on content and launch faster.`,
          `Every ${tech.name} ${tech.singular} lists its license, included files and version, so you know exactly what you are downloading before you start.`,
        ],
      },
      {
        heading: `How to install a ${tech.name} ${tech.singular}`,
        paragraphs: [TECH_INSTALL_HINT[technology.slug] ?? 'Download the ZIP file and follow the installation steps on the theme page.'],
      },
    ],
    faqs: [
      {
        id: 'faq-free',
        question: `Are these ${tech.name} ${tech.plural} really free?`,
        answer: `Yes. Every ${tech.name} ${tech.singular} on ${siteConfig.name} is free to download with no payment and no account. Each file is delivered through a secure, single-use link.`,
      },
      {
        id: 'faq-commercial',
        question: `Can I use a free ${tech.name} ${tech.singular} for a commercial website?`,
        answer: `Most themes allow personal and commercial use, including client work, but each one has its own license. Check the License tab on the ${tech.singular} page before you publish.`,
      },
      {
        id: 'faq-install',
        question: `How do I install a ${tech.name} ${tech.singular}?`,
        answer: TECH_INSTALL_HINT[technology.slug] ?? 'Download the ZIP file and follow the installation steps on the theme page.',
      },
      {
        id: 'faq-count',
        question: `How many free ${tech.name} ${tech.plural} are available?`,
        answer: `There ${count === 1 ? 'is' : 'are'} currently ${count} free ${tech.name} ${count === 1 ? tech.singular : tech.plural} on ${siteConfig.name}, and new ones are added regularly.`,
      },
    ],
  };
}

export function categorySeo(category, themes = []) {
  const phrase = categoryPhrase(category.slug, category.name);
  const count = category.themeCount ?? themes.length;
  const year = currentYear();
  const top = topThemeNames(themes);
  const techs = [...new Set(themes.map((theme) => techTerms(theme.technology, theme.technologyName).name))];

  return {
    metaTitle: `Free ${titleCase(phrase)} Themes & Templates Download (${year})`.length <= 60
      ? `Free ${titleCase(phrase)} Themes & Templates Download (${year})`
      : `Free ${titleCase(phrase)} Themes Download (${year})`,
    h1: `Free ${category.name} Themes & Templates`,
    metaDescription: clampText(
      `Download ${count > 1 ? `${count} ` : ''}free ${phrase} themes and templates${techs.length ? ` for ${joinList(techs.slice(0, 4))}` : ''}. ${category.summary} No sign-up.`,
    ),
    keywords: [
      `free ${phrase} themes`,
      `free ${phrase} templates`,
      `free ${phrase} website template`,
      `${phrase} theme free download`,
      `best free ${phrase} themes ${year}`,
      ...techs.slice(0, 4).map((tech) => `free ${tech} ${phrase} theme`),
    ].map((keyword) => keyword.toLowerCase()),
    article: [
      {
        heading: `Download free ${phrase} themes and templates`,
        paragraphs: [
          `Browse ${count > 1 ? `${count} ` : ''}free ${phrase} themes${techs.length ? ` built with ${joinList(techs)}` : ''}. ${category.description ?? ''}`.trim(),
          top.length ? `Popular ${phrase} templates include ${joinList(top)}.` : '',
        ].filter(Boolean),
      },
      {
        heading: `How to choose a free ${phrase} theme`,
        paragraphs: [
          `Start with the platform you already use — Shopify, WordPress, React, Next.js, Laravel, Bootstrap or plain HTML/CSS — then compare screenshots, features and included files. Each ${phrase} theme page lists its license so you can confirm it fits personal or commercial use.`,
        ],
      },
    ],
    faqs: [
      {
        id: 'faq-free',
        question: `Are these ${phrase} themes free to download?`,
        answer: `Yes. Every ${phrase} theme and template on ${siteConfig.name} is free — no payment, no account. Files are delivered through a secure, single-use download link.`,
      },
      {
        id: 'faq-platforms',
        question: `Which platforms do the ${phrase} themes support?`,
        answer: techs.length
          ? `${capitalize(phrase)} themes are currently available for ${joinList(techs)}. Use the filters to show one platform only.`
          : `Use the technology filter to find ${phrase} themes for your platform.`,
      },
      {
        id: 'faq-commercial',
        question: `Can I use a free ${phrase} template for a client website?`,
        answer: 'Most themes allow commercial and client use, but licenses differ. Read the License tab on each theme page before you publish.',
      },
    ],
  };
}

/* -------------------------------------------------------------- catalog */

export const catalogSeo = {
  metaTitle: 'Free Website Themes & Templates Download',
  h1: 'Free website themes & templates',
  metaDescription:
    'Download free website themes and templates for Shopify, WordPress, React, Next.js, Laravel, Bootstrap and HTML/CSS. No sign-up, clear licenses, secure downloads.',
  keywords: [
    'free website themes',
    'free website templates download',
    'free themes download',
    'free html templates',
    'free shopify themes',
    'free wordpress themes',
    'free react templates',
    'free next.js templates',
  ],
};
