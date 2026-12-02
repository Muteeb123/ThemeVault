import 'server-only';
import { AD_PLACEMENTS } from '@/config/advertisements';
import { adsenseClientId } from '@/lib/adsense';

/**
 * Google AdSense display ads. Configured by env vars only (no secrets — the publisher id is public):
 *   ADSENSE_CLIENT_ID=ca-pub-XXXXXXXXXXXXXXXX   (enables the provider, the loader script and /ads.txt)
 *   ADSENSE_SLOT_DEFAULT=1234567890             (optional: one responsive unit used everywhere)
 *   ADSENSE_SLOT_<PLACEMENT>=1234567890         (optional per-slot ids, see config/advertisements.js)
 * Without slot ids no manual units render, and Auto ads (switched on in the AdSense dashboard)
 * place ads on their own. AdSense has no rewarded format here, so the download step stays off.
 */
export const adsenseProvider = {
  id: 'adsense',
  name: 'Google AdSense',
  description: 'Responsive AdSense display units in every placement, plus Auto ads. Set ADSENSE_CLIENT_ID to enable.',
  implemented: true,
  isConfigured: () => Boolean(adsenseClientId()),
  supports: { display: true, rewarded: false },

  renderPlacement(placement) {
    const config = AD_PLACEMENTS[placement];
    const slot = (config && process.env[`ADSENSE_SLOT_${config.envKey}`]) || process.env.ADSENSE_SLOT_DEFAULT;
    if (!slot || !/^\d{6,20}$/.test(slot.trim())) return null;
    return { kind: 'adsense', client: adsenseClientId(), slot: slot.trim() };
  },

  startRewarded() {
    throw new Error('Google AdSense does not provide rewarded download ads');
  },
  async verifyCompletion() {
    return { ok: false, reason: 'provider_not_supported' };
  },
};
