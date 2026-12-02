export const technologies = [
  {
    slug: 'shopify',
    name: 'Shopify',
    icon: 'shopping-bag',
    summary: 'Online store themes built on Online Store 2.0 sections and Liquid.',
    description:
      'Shopify themes on ThemeVault are built around Online Store 2.0: JSON templates, reusable sections and app blocks, so merchants can rearrange pages from the theme editor without touching Liquid. Each theme is structured for fast product discovery, clean collection filtering and a focused cart experience.',
    fileFormat: 'ZIP (Shopify theme package)',
    relatedSlugs: ['nextjs', 'react', 'wordpress'],
  },
  {
    slug: 'wordpress',
    name: 'WordPress',
    icon: 'newspaper',
    summary: 'Block-ready WordPress themes for content sites, agencies and blogs.',
    description:
      'WordPress themes here are block-first: they ship with theme.json design settings, reusable block patterns and template parts, so editors can manage layouts in the Site Editor. They suit agencies, publishers, local businesses and anyone who wants a familiar content management workflow.',
    fileFormat: 'ZIP (WordPress theme)',
    relatedSlugs: ['html-css', 'bootstrap', 'shopify'],
  },
  {
    slug: 'react',
    name: 'React',
    icon: 'atom',
    summary: 'Component-driven React templates for dashboards and product sites.',
    description:
      'React templates are organized around small, composable components and a predictable folder structure. They are ideal starting points for single-page dashboards, internal tools and marketing sites that need rich interactivity, and they work with Vite or any modern React toolchain.',
    fileFormat: 'ZIP (source project)',
    relatedSlugs: ['nextjs', 'laravel', 'html-css'],
  },
  {
    slug: 'nextjs',
    name: 'Next.js',
    icon: 'triangle',
    summary: 'App Router templates with server rendering and strong SEO defaults.',
    description:
      'Next.js templates use the App Router with server components by default, file-based metadata and image optimization. They are a strong fit for SaaS marketing sites, documentation, analytics products and portfolios where performance and search visibility matter.',
    fileFormat: 'ZIP (source project)',
    relatedSlugs: ['react', 'shopify', 'laravel'],
  },
  {
    slug: 'laravel',
    name: 'Laravel',
    icon: 'server',
    summary: 'Blade-based admin panels and app starters for Laravel projects.',
    description:
      'Laravel themes provide Blade layouts, reusable view components and Vite-powered assets that drop into a standard Laravel application. They focus on admin panels, back-office tools and business apps where clean data tables and forms are essential.',
    fileFormat: 'ZIP (Laravel resources)',
    relatedSlugs: ['react', 'bootstrap', 'nextjs'],
  },
  {
    slug: 'html-css',
    name: 'HTML/CSS',
    icon: 'file-code',
    summary: 'Dependency-free static templates you can host anywhere.',
    description:
      'HTML/CSS templates are hand-structured, dependency-free static sites with semantic markup and modern CSS. Open them in a browser, edit the content and upload to any host — no build step required. They are perfect for portfolios, landing pages and small business sites.',
    fileFormat: 'ZIP (static site)',
    relatedSlugs: ['bootstrap', 'wordpress', 'react'],
  },
  {
    slug: 'bootstrap',
    name: 'Bootstrap',
    icon: 'layers',
    summary: 'Responsive Bootstrap 5 templates with familiar utility classes.',
    description:
      'Bootstrap templates use Bootstrap 5 components and utilities with a custom Sass layer, so teams already familiar with the framework can customize them quickly. They cover corporate sites, restaurants and landing pages with a reliable responsive grid.',
    fileFormat: 'ZIP (static site + Sass)',
    relatedSlugs: ['html-css', 'laravel', 'wordpress'],
  },
  {
    slug: 'vue',
    name: 'Vue',
    icon: 'code',
    summary: 'Vue.js front-end templates built from single-file components.',
    description:
      'Vue templates are built from single-file components with a standard Node build setup. Install the dependencies, run the dev server and adapt the components and data to your project.',
    fileFormat: 'ZIP (Vue project)',
    relatedSlugs: ['react', 'nextjs', 'svelte'],
  },
  {
    slug: 'svelte',
    name: 'Svelte',
    icon: 'code',
    summary: 'Svelte and SvelteKit templates compiled to lean JavaScript.',
    description:
      'Svelte templates use Svelte components (often with SvelteKit for routing). Install the dependencies, run the dev server and edit the components to fit your content.',
    fileFormat: 'ZIP (Svelte project)',
    relatedSlugs: ['vue', 'react', 'nextjs'],
  },
  {
    slug: 'prestashop',
    name: 'PrestaShop',
    icon: 'store',
    summary: 'Store themes for the PrestaShop e-commerce platform.',
    description:
      'PrestaShop themes are installed from the PrestaShop back office and usually ship with their own modules and sample data. They suit online stores that run on PrestaShop.',
    fileFormat: 'ZIP (PrestaShop theme package)',
    relatedSlugs: ['shopify', 'wordpress'],
  },
];
