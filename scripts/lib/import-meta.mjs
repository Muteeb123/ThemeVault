/**
 * Metadata helpers for the theme importer: names, versions, technology and category detection.
 * Everything is derived from what is inside a package; nothing is invented.
 */
export const ENVATO_SUFFIX = /-\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2}-utc$/i;

export function slugify(text) {
  return String(text || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100)
    .replace(/-+$/g, '');
}

/** "themeforest-d4T2I6Qy-luxride-…-template (1).zip" → { base: "luxride-…-template", stamp, copy } */
export function parsePackageName(fileName) {
  let name = fileName.replace(/\.zip$/i, '');
  const copy = / \(\d+\)$/.test(name);
  name = name.replace(/ \(\d+\)$/, '');
  const stampMatch = name.match(/-(\d{4})-(\d{2})-(\d{2})-(\d{2})-(\d{2})-(\d{2})-utc$/i);
  const stamp = stampMatch ? stampMatch.slice(1).join('') : '';
  name = name.replace(ENVATO_SUFFIX, '').replace(/^themeforest-[A-Za-z0-9]{6,10}-/i, '');
  return { base: slugify(name), stamp, copy };
}

const WORD_CASE = {
  html: 'HTML', html5: 'HTML5', css: 'CSS', js: 'JS', wp: 'WP', wordpress: 'WordPress', woocommerce: 'WooCommerce', shopify: 'Shopify',
  nextjs: 'Next.js', next: 'Next', react: 'React', vue: 'Vue', svelte: 'Svelte', nft: 'NFT', rtl: 'RTL', sdk: 'SDK', expo: 'Expo',
  elementor: 'Elementor', prestashop: 'PrestaShop', tailwind: 'Tailwind', strapi: 'Strapi', ui: 'UI', app: 'app',
};
const SMALL = new Set(['and', 'or', 'for', 'with', 'of', 'the', 'a', 'an', 'to', 'in', 'on', 't']);

export function humanize(slug) {
  return slug
    .split('-')
    .filter(Boolean)
    .map((word, index) => WORD_CASE[word] ?? (index > 0 && SMALL.has(word) ? word : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(' ')
    .replace(/\b(\d) (\d)\b/g, '$1.$2'); // "2 0" → "2.0"
}

export function cleanVersion(value) {
  const match = String(value || '').match(/(\d{1,3}(?:\.\d{1,4}){1,3})/);
  if (!match) return '';
  const version = match[1];
  return ['0.0.0', '0.1.0', '0.0.1'].includes(version) ? '' : version.slice(0, 20);
}

export function versionFromPath(path) {
  const match = path.match(/(?:^|[ _/-])v\.?(\d{1,3}(?:\.\d{1,4}){1,3})/i) || path.match(/_(\d{1,3}(?:\.\d{1,4}){2})(?:\/|$)/);
  return match ? cleanVersion(match[1]) : '';
}

export function parseCssHeaders(css) {
  const block = css.slice(0, 8192).match(/\/\*([\s\S]*?)\*\//)?.[1] ?? '';
  const headers = {};
  for (const line of block.split(/\r?\n/)) {
    const m = line.match(/^\s*\*?\s*([A-Za-z][A-Za-z ]{1,30}):\s*(.+?)\s*$/);
    if (m) headers[m[1].trim().toLowerCase()] = m[2].trim();
  }
  return headers;
}

export function stripHtml(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#0?39;|&rsquo;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&[a-z]+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const GENERIC_SENTENCE = /(thank you|thanks for|purchas|support|documentation|user guide|guide|if you have any|please|this document|ticket|rate us|lorem ipsum|update|changelog|copyright|customer|happy|compile|install|npm |yarn |node\.?js|bootstrapped|redirect|gulp|this is a new|you will find|https?:|\+ |folder|\.zip|upload|\bfiles?\b)/i;
const BOILERPLATE = /(thank you|thanks for|purchas|lorem ipsum)/i;

/** Theme header descriptions are written by the author: keep them unless they are boilerplate. Max two sentences. */
export function headerDescription(text) {
  const value = String(text || '').replace(/\s+/g, ' ').trim();
  if (value.length < 25 || BOILERPLATE.test(value)) return null;
  const sentences = value.match(/[^.!?]+[.!?]+/g) ?? [value];
  let out = '';
  for (const sentence of sentences) {
    if ((out + sentence).length > 255) break;
    out += sentence;
  }
  return (out || value.slice(0, 254)).trim();
}

/** Official WordPress.org feature/subject tags are generic; they are not used for categories. */
export const WP_OFFICIAL_TAGS = new Set('blog e-commerce education entertainment food-and-drink holiday news photography portfolio grid-layout one-column two-columns three-columns four-columns left-sidebar right-sidebar wide-blocks accessibility-ready block-patterns block-styles buddypress custom-background custom-colors custom-header custom-logo custom-menu editor-style featured-image-header featured-images flexible-header footer-widgets front-page-post-form full-site-editing full-width-template microformats post-formats rtl-language-support sticky-post style-variations template-editing theme-options threaded-comments translation-ready'.split(' '));

/** A real, descriptive sentence from docs (or null). */
export function goodSentence(text, { min = 40, max = 400 } = {}) {
  const value = String(text || '').replace(/\s+/g, ' ').trim();
  if (value.length < min || GENERIC_SENTENCE.test(value)) return null;
  return value.length > max ? `${value.slice(0, max - 1).replace(/\s+\S*$/, '')}…` : value;
}

export function docIntro(html) {
  const paragraphs = [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => stripHtml(m[1]));
  for (const paragraph of paragraphs.slice(0, 15)) {
    const sentence = goodSentence(paragraph);
    if (sentence) return sentence;
  }
  return null;
}

export function readmeParts(text) {
  const result = { intro: null, installation: [] };
  const cleaned = text.replace(/\r\n/g, '\n');
  const blocks = cleaned.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  for (const block of blocks.slice(0, 12)) {
    if (/^(=|#|\*\*|contributors:|tags:|requires|tested|stable tag|license)/im.test(block)) continue;
    const sentence = goodSentence(block.replace(/\n/g, ' '));
    if (sentence) {
      result.intro = sentence;
      break;
    }
  }
  const install = cleaned.match(/(?:^|\n)\s*(?:==+|#+)\s*Installation\s*(?:==+)?\s*\n([\s\S]*?)(?:\n\s*(?:==+|#+)\s*\w|$)/i);
  if (install) {
    result.installation = install[1]
      .split('\n')
      .map((line) => line.replace(/^\s*(?:\d+[.)]|[-*•])\s*/, '').trim())
      .filter((line) => line.length > 8 && line.length <= 300)
      .slice(0, 8);
  }
  return result;
}

const TAG_FEATURES = {
  'custom-menu': 'Custom menus', 'custom-menus': 'Custom menus', 'custom-logo': 'Custom logo', 'custom-header': 'Custom header',
  'custom-background': 'Custom background', 'custom-colors': 'Custom colours', 'featured-images': 'Featured images',
  'theme-options': 'Theme options panel', 'translation-ready': 'Translation ready', 'rtl-language-support': 'RTL language support',
  'threaded-comments': 'Threaded comments', 'sticky-post': 'Sticky posts', 'post-formats': 'Post formats', 'full-width-template': 'Full-width template',
  'block-styles': 'Block styles', 'wide-blocks': 'Wide blocks', 'editor-style': 'Editor styles', 'e-commerce': 'E-commerce ready',
  'footer-widgets': 'Footer widgets', 'left-sidebar': 'Left sidebar layout', 'right-sidebar': 'Right sidebar layout', 'grid-layout': 'Grid layout',
  'one-column': 'One-column layout', 'two-columns': 'Two-column layout', 'three-columns': 'Three-column layout', 'flexible-header': 'Flexible header',
  'full-site-editing': 'Full site editing', 'accessibility-ready': 'Accessibility ready',
};

export function featuresFromTags(tags) {
  const out = [];
  for (const tag of String(tags || '').split(',').map((t) => t.trim().toLowerCase())) {
    const label = TAG_FEATURES[tag];
    if (label && !out.includes(label)) out.push(label);
  }
  return out.slice(0, 12);
}

const DEP_FEATURES = [
  ['next', 'Next.js'], ['react', 'React'], ['vue', 'Vue'], ['nuxt', 'Nuxt'], ['svelte', 'Svelte'], ['@sveltejs/kit', 'SvelteKit'],
  ['expo', 'Expo'], ['react-native', 'React Native'], ['tailwindcss', 'Tailwind CSS'], ['bootstrap', 'Bootstrap'], ['react-bootstrap', 'React Bootstrap'],
  ['typescript', 'TypeScript'], ['vite', 'Vite'], ['sass', 'Sass'], ['redux', 'Redux'], ['@reduxjs/toolkit', 'Redux Toolkit'], ['swiper', 'Swiper sliders'],
  ['framer-motion', 'Framer Motion animations'], ['gsap', 'GSAP animations'], ['@mui/material', 'Material UI'], ['apexcharts', 'ApexCharts'],
  ['chart.js', 'Chart.js'], ['strapi', 'Strapi'], ['@strapi/strapi', 'Strapi'], ['next-auth', 'NextAuth'], ['i18next', 'Internationalisation (i18next)'],
];

export function featuresFromPackageJson(pkg) {
  const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
  const out = [];
  for (const [dep, label] of DEP_FEATURES) {
    if (!deps[dep]) continue;
    const major = String(deps[dep]).match(/\d+/)?.[0];
    const text = major && ['next', 'react', 'vue', 'svelte', 'tailwindcss', 'bootstrap', 'expo'].includes(dep) ? `${label} ${major}` : label;
    if (!out.some((item) => item.startsWith(label))) out.push(text);
  }
  return out.slice(0, 10);
}

/** Ordered rules: the first matching category wins. Keywords are matched as whole words. */
const CATEGORY_RULES = [
  ['admin-dashboards', ['admin']],
  ['restaurant-food', ['restaurant', 'food', 'foodie', 'pizza', 'coffee', 'cafe', 'bakery', 'pastry', 'bread', 'cooking', 'cook', 'recipe', 'recipes', 'ice', 'cream', 'vegan', 'eat', 'eats', 'kitchen', 'bar', 'honey', 'beekeeping', 'wine', 'liquor', 'organic', 'nutrition', 'grocery', 'cupcake', 'candy']],
  ['architecture-real-estate', ['real', 'estate', 'property', 'properties', 'realty', 'architecture', 'interior', 'roofing', 'construction', 'apartment', 'mansion']],
  ['travel-hospitality', ['travel', 'tour', 'hotel', 'booking', 'taxi', 'limousine', 'chauffeur', 'rental', 'car-hire', 'hire', 'resort']],
  ['health-fitness', ['health', 'fitness', 'gym', 'medical', 'clinic', 'veterinary', 'yoga', 'spa', 'dental']],
  ['education', ['education', 'school', 'course', 'courses', 'university', 'learning', 'lms', 'kindergarten']],
  ['blog-magazine', ['blog', 'blogger', 'bloggers', 'magazine', 'news', 'newspaper', 'journal']],
  ['ecommerce', ['ecommerce', 'e-commerce', 'shop', 'store', 'woocommerce', 'marketplace', 'fashion', 'clothing', 'jewelry', 'jewellery', 'furniture', 'shoes', 'boutique', 'florist', 'plant', 'pet', 'hat', 'helmet', 'pottery', 'handmade', 'kids', 'decor']],
  ['portfolio', ['portfolio', 'agency', 'creative', 'studio', 'personal', 'resume', 'photography', 'photographer', 'wedding']],
  ['saas-startup', ['saas', 'startup', 'app', 'software', 'crypto', 'nft', 'fintech', 'finance', 'landing']],
  ['business-corporate', ['business', 'corporate', 'company', 'services', 'service', 'cleaning', 'clean', 'repair', 'mechanic', 'auto', 'car', 'solar', 'energy', 'pool', 'detailing', 'consulting', 'industry', 'factory']],
  ['admin-dashboards', ['dashboard', 'dashboards']], // weak: only when nothing else matches as strongly
];

export function guessCategory(text) {
  const words = new Set(String(text || '').toLowerCase().split(/[^a-z0-9-]+|-/).filter(Boolean));
  const matches = [];
  for (const [order, [slug, keywords]] of CATEGORY_RULES.entries()) {
    const hits = keywords.filter((k) => words.has(k));
    if (hits.length) matches.push({ slug, hits: hits.length, order, evidence: hits.slice(0, 3).join(', ') });
  }
  // Most keyword hits wins; ties go to the more specific (earlier) rule.
  matches.sort((a, b) => b.hits - a.hits || a.order - b.order);
  return matches[0] ?? null;
}

const TYPE_TOKENS = new Set(['template', 'templates', 'theme', 'themes', 'html', 'html5', 'css', 'wordpress', 'wordpres', 'wp', 'shopify', 'shopif', 'elementor', 'kit', 'kits', 'react', 'js', 'nextjs', 'next', 'vue', 'svelte', 'prestashop', 'tailwind', 'expo', 'sdk', 'woocommerce', 'rtl', 'responsive']);
const TRUNCATED = /^(ele|elem|elementor|t|te|tem|temp|templ|templa|templat|pr|pre|prem|wordpres|wordpre|fram|shopif|the|them)$/;

/** Splits an Envato-style package name into a display name and its trailing type words. */
export function splitBaseName(base) {
  const words = base.split('-').filter(Boolean);
  // Envato cuts long names mid-word; drop a dangling fragment.
  if (words.length > 3 && TRUNCATED.test(words.at(-1))) words.pop();
  // "baby-shop-and-kids-store-html-template-kidify": the brand comes after the type words.
  const lastType = words.findLastIndex((w) => TYPE_TOKENS.has(w));
  const keywordSet = new Set(CATEGORY_RULES.flatMap(([, k]) => k));
  if (lastType > 0 && lastType === words.length - 2 && !TYPE_TOKENS.has(words.at(-1)) && !keywordSet.has(words.at(-1))) {
    const brand = words.pop();
    while (words.length > 1 && TYPE_TOKENS.has(words.at(-1))) words.pop();
    return { name: `${brand}-${words.join('-')}`, type: '', brand };
  }
  const tail = [];
  while (words.length > 1 && (TYPE_TOKENS.has(words.at(-1)) || /^\d+$/.test(words.at(-1)))) tail.unshift(words.pop());
  return { name: words.join('-'), type: tail.join('-') };
}
