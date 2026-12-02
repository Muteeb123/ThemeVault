/**
 * Display ad placements. Whether a slot shows is decided by the admin ad settings in the
 * database (/admin/ads). Each slot reserves its height up front so nothing shifts (no CLS).
 * Ads never appear in the hero or above-the-fold discovery: the listing slot sits after the
 * results grid and the detail slot under the download panel.
 */
export const AD_PLACEMENTS = {
  'themes-listing': { setting: 'listing', minHeight: 120, layout: 'banner' },
  'theme-detail': { setting: 'detail', minHeight: 250, layout: 'box' },
};
