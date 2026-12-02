import 'server-only';
import { TEST_DISPLAY_CREATIVES, TEST_REWARDED_CREATIVE } from '../creatives';

/**
 * Built-in test provider. Display slots show labelled house creatives; the rewarded
 * download ad is a visible countdown. Its completion proof is time only: the server checks
 * that at least `min_seconds` passed on its own clock. It does not prove attention.
 */
export const testProvider = {
  id: 'test',
  name: 'Test ads (built in)',
  description: 'Labelled house creatives and a timed test ad. No third-party network, no tracking.',
  implemented: true,
  isConfigured: () => true,
  supports: { display: true, rewarded: true },

  /** Display slot descriptor (rendered by the server-side AdSlot). */
  renderPlacement(placement, { seed = 0 } = {}) {
    const index = (placement.length + seed) % TEST_DISPLAY_CREATIVES.length;
    return { kind: 'house', creative: TEST_DISPLAY_CREATIVES[index] };
  },

  /** Client config for the rewarded ad shown before a download. */
  startRewarded({ minSeconds }) {
    return { kind: 'timer', minSeconds, creative: TEST_REWARDED_CREATIVE };
  },

  /** Provider-specific proof. Elapsed time, expiry and binding are verified by the core service. */
  async verifyCompletion() {
    return { ok: true };
  },
};
