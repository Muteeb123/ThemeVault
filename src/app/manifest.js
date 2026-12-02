import { brandColors } from '@/config/brandColors';
import { siteConfig } from '@/config/site';

export default function manifest() {
  return {
    name: siteConfig.name,
    short_name: siteConfig.shortName,
    description: siteConfig.description,
    start_url: '/',
    display: 'standalone',
    background_color: brandColors.background,
    theme_color: brandColors.heroBg,
    lang: siteConfig.language,
    icons: [
      { src: '/icon', sizes: '64x64', type: 'image/png', purpose: 'any' },
      { src: '/apple-icon', sizes: '180x180', type: 'image/png', purpose: 'any' },
    ],
  };
}
