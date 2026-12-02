/**
 * Centralized branding and site-wide configuration.
 * Change values here to rebrand the entire website (titles, metadata,
 * navigation, footer, structured data and generated icons).
 */

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://themevault-six.vercel.app').replace(/\/$/, '');

export const siteConfig = {
  name: 'ThemeVault',
  shortName: 'ThemeVault',
  tagline: 'Free, production-ready website themes',
  description:
    'Download free website themes and templates for Shopify, WordPress, React, Next.js, Laravel, HTML/CSS and Bootstrap. No sign-up, clear licenses, secure downloads.',
  url: siteUrl,
  locale: 'en_US',
  language: 'en',

  // AdSense publisher id (ca-pub-…). Used in the public-site head snippet and account meta tag.
  adsenseClient: 'ca-pub-9676179111070538',

  // Leave empty until a real, monitored address exists. Pages show a
  // "coming soon" notice instead of inventing contact details.
  contactEmail: '',

  logo: {
    // The logo is a text wordmark built from `name`; `accentFrom` is the index where the
    // teal part starts ("Theme" + "Vault"). Set to null for a single-colour wordmark.
    accentFrom: 5,
    // Optional image logo in /public/branding. When set, it replaces the wordmark.
    image: null,
    alt: 'ThemeVault logo',
  },

  // Only links with an href are rendered.
  socialLinks: [
    { label: 'GitHub', href: '' },
    { label: 'X', href: '' },
    { label: 'Dribbble', href: '' },
  ],

  seo: {
    titleTemplate: '%s | ThemeVault',
    defaultTitle: 'ThemeVault — Free Website Themes & Templates Download',
    keywords: [
      'free website themes',
      'free website templates download',
      'free themes download',
      'free Shopify themes',
      'free WordPress themes',
      'free React templates',
      'free Next.js templates',
      'free Bootstrap templates',
      'free HTML templates',
      'free Laravel admin templates',
      'free admin dashboard templates',
      'free ecommerce themes',
    ],
    ogImage: '/opengraph-image',
    twitterHandle: '',
    // Google Search Console ownership token (public; rendered as a meta tag). GOOGLE_SITE_VERIFICATION overrides it.
    googleSiteVerification: 'LVIgu5hMU8NOaBm9YOMDDSKc_64lucJ5j_K3_C0ExeY',
  },

  copyright: {
    holder: 'ThemeVault',
    startYear: 2026,
    notice: 'All theme trademarks belong to their respective owners.',
  },

  catalog: {
    pageSize: 20, // Fills 4 and 5 columns (catalog at ~1440 and 1920) and 2 on tablets.
  },

  navigation: [
    { label: 'Home', href: '/', icon: 'home' },
    { label: 'Explore Themes', href: '/themes', icon: 'layout-grid' },
    { label: 'Categories', href: '/categories', icon: 'folders' },
    { label: 'Technologies', href: '/technologies', icon: 'code' },
    { label: 'About', href: '/about', icon: 'info' },
  ],

  footerNavigation: [
    {
      title: 'Explore',
      links: [
        { label: 'All themes', href: '/themes' },
        { label: 'Categories', href: '/categories' },
        { label: 'Technologies', href: '/technologies' },
        { label: 'How downloads work', href: '/how-downloads-work' },
      ],
    },
    {
      title: 'Company',
      links: [
        { label: 'About us', href: '/about' },
        { label: 'Contact us', href: '/contact' },
        { label: 'FAQ', href: '/faq' },
      ],
    },
    {
      title: 'Legal',
      links: [
        { label: 'Privacy policy', href: '/privacy-policy' },
        { label: 'Terms and conditions', href: '/terms' },
        { label: 'Copyright & DMCA', href: '/dmca' },
      ],
    },
  ],
};

export function getCopyrightText(year = new Date().getFullYear()) {
  const { holder, startYear } = siteConfig.copyright;
  const range = year > startYear ? `${startYear}–${year}` : `${startYear}`;
  return `© ${range} ${holder}. All rights reserved.`;
}
