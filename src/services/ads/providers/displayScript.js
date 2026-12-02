import 'server-only';

/**
 * Skeleton: generic "script / display" network adapter (NOT CONFIGURED).
 * To implement: load the network's tag in a client component that mounts into the reserved
 * slot (see components/advertisements/AdSlot.jsx), with publisher/slot ids from env vars,
 * and add the network's domains to any Content-Security-Policy. No network is wired up.
 */
export const displayScriptProvider = {
  id: 'display-script',
  name: 'Display network (script tag)',
  description: 'Adapter skeleton for a script-based display network. Not configured.',
  implemented: false,
  isConfigured: () => false,
  supports: { display: true, rewarded: false },
  renderPlacement() {
    return null; // would return { kind: 'script', src, slotId, width, height }
  },
  startRewarded() {
    throw new Error('display-script does not support rewarded ads');
  },
  async verifyCompletion() {
    return { ok: false, reason: 'provider_not_configured' };
  },
};
