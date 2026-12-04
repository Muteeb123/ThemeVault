import 'server-only';
import { monetagDirectLinkUrl } from '@/config/advertisements';

/**
 * Monetag Direct Link before a download. The visitor opens the sponsor page in a new tab
 * (a normal link click, so popup blockers do not stop it), then a countdown runs and the
 * server checks that `min_seconds` passed on its own clock. A direct link gives no
 * completion callback, so, like the test provider, the proof is time only.
 *
 * URL: MONETAG_DIRECT_LINK_URL, or the default in config/advertisements.js.
 */
export const monetagDirectProvider = {
  id: 'monetag-direct',
  name: 'Monetag Direct Link',
  description: 'Opens the Monetag direct link in a new tab before the download, then a short countdown. Set MONETAG_DIRECT_LINK_URL to change the link.',
  implemented: true,
  isConfigured: () => Boolean(monetagDirectLinkUrl()),
  supports: { display: false, rewarded: true },

  renderPlacement() {
    return null;
  },

  startRewarded({ minSeconds }) {
    return {
      kind: 'direct-link',
      url: monetagDirectLinkUrl(),
      minSeconds,
      creative: {
        title: 'Open the sponsor page to unlock your download',
        body: 'The sponsor page opens in a new tab. Come back to this tab once the countdown finishes.',
      },
    };
  },

  async verifyCompletion() {
    return { ok: true };
  },
};
