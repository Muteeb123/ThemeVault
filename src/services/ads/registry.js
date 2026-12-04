import 'server-only';
import { adsenseProvider } from './providers/adsense';
import { displayScriptProvider } from './providers/displayScript';
import { monetagDirectProvider } from './providers/monetagDirect';
import { rewardedSsvProvider } from './providers/rewardedSsv';
import { testProvider } from './providers/test';

/**
 * Provider registry. Every provider implements:
 *   id, name, description, implemented, isConfigured(), supports { display, rewarded },
 *   renderPlacement(placement, ctx) -> descriptor | null          (display slots)
 *   startRewarded({ session, theme, minSeconds }) -> client config (download ad)
 *   verifyCompletion({ session, request, body }) -> { ok, reason } (provider proof, e.g. SSV)
 */
const PROVIDERS = [testProvider, monetagDirectProvider, adsenseProvider, displayScriptProvider, rewardedSsvProvider];

export const getProvider = (id) => PROVIDERS.find((provider) => provider.id === id) ?? null;

const servesDownloadAd = (provider) => Boolean(provider?.supports.rewarded && provider.isConfigured());

/**
 * Provider for the download-step ad: the selected one if it has a download format, otherwise the
 * Monetag Direct Link when configured (so AdSense can keep the display slots). null = no ad available.
 */
export const getDownloadProvider = (id) => {
  const selected = getProvider(id);
  if (servesDownloadAd(selected)) return selected;
  return servesDownloadAd(monetagDirectProvider) ? monetagDirectProvider : null;
};

/** True when a download-step ad can be served right now. */
export const canServeDownloadAd = (id) => Boolean(getDownloadProvider(id));

export const listProviders = () =>
  PROVIDERS.map(({ id, name, description, implemented, isConfigured, supports }) => ({ id, name, description, implemented, configured: isConfigured(), supports }));
