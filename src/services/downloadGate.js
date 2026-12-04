import 'server-only';
import { canServeDownloadAd } from '@/services/ads/registry';
import { consumeVerifiedSession } from '@/services/ads/sessions';
import { adModes, getAdSettings } from '@/services/ads/settings';

/**
 * Download gate, called by issueDownloadToken after availability and rate limits pass.
 * - Ads off, or "require ad for download" off → allow (Phase 3 direct flow).
 * - Required → this browser must hold a server-verified, unconsumed ad session for THIS theme.
 *   The session is consumed atomically here, so one ad unlocks exactly one download link.
 */
export async function canIssueDownload(theme, request) {
  const settings = await getAdSettings();
  if (!adModes(settings).enforce) return { ok: true };
  // No ad can be served (provider missing or not configured): let the visitor continue.
  if (!canServeDownloadAd(settings.provider)) return { ok: true, noAdAvailable: true };
  if (await consumeVerifiedSession(theme, request)) return { ok: true, adSessionConsumed: true };
  return { ok: false, status: 403, reason: 'ad_required', message: 'Please watch the short ad before downloading.' };
}
