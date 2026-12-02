import 'server-only';
import { dialect, isDbConfigured, query } from '@/lib/db';

/**
 * Ad settings (single DB row, id = 1). A missing row or no database means everything is off.
 * Cached in memory for 30 seconds; saving clears the cache in this process.
 */
export const AD_DEFAULTS = Object.freeze({
  adsEnabled: false,
  placementListing: false,
  placementDetail: false,
  placementDownload: false,
  requireAdForDownload: false,
  provider: 'test',
  minWatchSeconds: 15,
  testMode: true,
  updatedAt: null,
  updatedBy: null,
});
export const MIN_WATCH_BOUNDS = { min: 5, max: 60 };
const CACHE_MS = 30_000;

function fromRow(row) {
  if (!row) return { ...AD_DEFAULTS };
  return {
    adsEnabled: Boolean(row.ads_enabled),
    placementListing: Boolean(row.placement_listing),
    placementDetail: Boolean(row.placement_detail),
    placementDownload: Boolean(row.placement_download),
    requireAdForDownload: Boolean(row.require_ad_for_download),
    provider: row.provider,
    minWatchSeconds: Math.min(MIN_WATCH_BOUNDS.max, Math.max(MIN_WATCH_BOUNDS.min, Number(row.min_watch_seconds))),
    testMode: Boolean(row.test_mode),
    updatedAt: row.updated_at,
    updatedBy: row.updated_by_name ?? null,
  };
}

export async function getAdSettings({ fresh = false } = {}) {
  if (!isDbConfigured()) return { ...AD_DEFAULTS };
  const cached = globalThis.__themevaultAdSettings;
  if (!fresh && cached && Date.now() - cached.at < CACHE_MS) return cached.value;
  try {
    const [row] = await query('SELECT s.*, a.name AS updated_by_name FROM ad_settings s LEFT JOIN admins a ON a.id = s.updated_by WHERE s.id = 1');
    const value = fromRow(row);
    globalThis.__themevaultAdSettings = { at: Date.now(), value };
    return value;
  } catch (error) {
    // e.g. migration 003 not applied yet: fail closed to "ads off".
    console.error(`[ThemeVault] Could not read ad settings: ${error.message}`);
    return { ...AD_DEFAULTS };
  }
}

export async function saveAdSettings(values, adminId) {
  const row = {
    ads_enabled: values.adsEnabled ? 1 : 0,
    placement_listing: values.placementListing ? 1 : 0,
    placement_detail: values.placementDetail ? 1 : 0,
    placement_download: values.placementDownload ? 1 : 0,
    require_ad_for_download: values.requireAdForDownload ? 1 : 0,
    provider: values.provider,
    min_watch_seconds: values.minWatchSeconds,
    test_mode: values.testMode ? 1 : 0,
    updated_by: adminId,
  };
  if (dialect() === 'postgres') {
    const columns = Object.keys(row);
    await query(
      `INSERT INTO ad_settings (id, ${columns.join(', ')}) VALUES (1, ${columns.map(() => '?').join(', ')})
       ON CONFLICT (id) DO UPDATE SET ${columns.map((column) => `${column} = EXCLUDED.${column}`).join(', ')}`,
      Object.values(row),
    );
  } else {
    await query('INSERT INTO ad_settings SET id = 1, ? ON DUPLICATE KEY UPDATE ?', [row, row]);
  }
  globalThis.__themevaultAdSettings = null;
}

/** Derived behaviour used by pages and the download gate. */
export function adModes(settings) {
  const enforce = settings.adsEnabled && settings.requireAdForDownload;
  const showDownloadAd = settings.adsEnabled && (settings.placementDownload || settings.requireAdForDownload);
  return {
    listing: settings.adsEnabled && settings.placementListing,
    detail: settings.adsEnabled && settings.placementDetail,
    download: enforce ? 'required' : showDownloadAd ? 'optional' : 'off',
    enforce,
  };
}
