import 'server-only';

/**
 * Skeleton: rewarded-video network with server-side verification (SSV) (NOT CONFIGURED).
 *
 * Real rewarded networks call a server endpoint (or return a signed payload) when the viewer
 * finishes the ad. To implement:
 *   1. startRewarded(): return the network's client config, passing the ad session public id
 *      as the "custom data / user id" so the callback can be matched to the session.
 *   2. Add a callback route that verifies the network's signature (e.g. ECDSA/HMAC with the
 *      network's published keys), then marks the session verified.
 *   3. verifyCompletion(): check that a verified callback exists for this session.
 * Until then this adapter refuses every completion.
 */
export const rewardedSsvProvider = {
  id: 'rewarded-ssv',
  name: 'Rewarded network (server-side verification)',
  description: 'Adapter skeleton for a rewarded network with signed SSV callbacks. Not configured.',
  implemented: false,
  isConfigured: () => false,
  supports: { display: false, rewarded: true },
  renderPlacement() {
    return null;
  },
  startRewarded() {
    throw new Error('rewarded-ssv is not configured');
  },
  async verifyCompletion() {
    return { ok: false, reason: 'provider_not_configured' };
  },
};
