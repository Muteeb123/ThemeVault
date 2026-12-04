/**
 * Display ad placements. Whether a slot shows is decided by the admin ad settings in the
 * database (/admin/ads): `listing` covers the home page, catalog, category/technology landings
 * and info pages; `detail` covers theme pages. Each slot reserves its height up front so the
 * layout does not shift (no CLS). Nothing renders when ads are off.
 *
 * With Google AdSense, set one ad unit id per placement with ADSENSE_SLOT_<KEY> (key in
 * `envKey`) or a shared ADSENSE_SLOT_DEFAULT. Without any slot id, only AdSense Auto ads run.
 */
/** Monetag Direct Link shown before downloads (https only). MONETAG_DIRECT_LINK_URL overrides the default. */
const MONETAG_DIRECT_LINK_DEFAULT = 'https://uplcm.com/4/12419287';
export function monetagDirectLinkUrl() {
  const value = (process.env.MONETAG_DIRECT_LINK_URL ?? MONETAG_DIRECT_LINK_DEFAULT).trim();
  try {
    return new URL(value).protocol === 'https:' ? value : null;
  } catch {
    return null;
  }
}

/** Monetag site tag loaded on public pages (not /admin). Set MONETAG_TAG_ZONE="" to turn it off. */
export const MONETAG_TAG = {
  src: 'https://quge5.com/88/tag.min.js',
  zone: process.env.MONETAG_TAG_ZONE ?? '320342',
};

export const AD_PLACEMENTS = {
  'home-top': { setting: 'listing', minHeight: 120, layout: 'banner', envKey: 'HOME_TOP' },
  'home-middle': { setting: 'listing', minHeight: 120, layout: 'banner', envKey: 'HOME_MIDDLE' },
  'home-bottom': { setting: 'listing', minHeight: 120, layout: 'banner', envKey: 'HOME_BOTTOM' },
  'themes-top': { setting: 'listing', minHeight: 100, layout: 'banner', envKey: 'THEMES_TOP' },
  'themes-listing': { setting: 'listing', minHeight: 120, layout: 'banner', envKey: 'THEMES_LISTING' },
  'taxonomy-top': { setting: 'listing', minHeight: 100, layout: 'banner', envKey: 'TAXONOMY_TOP' },
  'taxonomy-bottom': { setting: 'listing', minHeight: 120, layout: 'banner', envKey: 'TAXONOMY_BOTTOM' },
  'content-bottom': { setting: 'listing', minHeight: 120, layout: 'banner', envKey: 'CONTENT_BOTTOM' },
  'theme-detail': { setting: 'detail', minHeight: 250, layout: 'box', envKey: 'THEME_SIDEBAR' },
  'theme-in-content': { setting: 'detail', minHeight: 120, layout: 'banner', envKey: 'THEME_IN_CONTENT' },
  'theme-bottom': { setting: 'detail', minHeight: 120, layout: 'banner', envKey: 'THEME_BOTTOM' },
};
