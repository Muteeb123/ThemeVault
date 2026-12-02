import 'server-only';
import { adsenseProvider } from './providers/adsense';
import { displayScriptProvider } from './providers/displayScript';
import { rewardedSsvProvider } from './providers/rewardedSsv';
import { testProvider } from './providers/test';

/**
 * Provider registry. Every provider implements:
 *   id, name, description, implemented, isConfigured(), supports { display, rewarded },
 *   renderPlacement(placement, ctx) -> descriptor | null          (display slots)
 *   startRewarded({ session, theme, minSeconds }) -> client config (download ad)
 *   verifyCompletion({ session, request, body }) -> { ok, reason } (provider proof, e.g. SSV)
 */
const PROVIDERS = [testProvider, adsenseProvider, displayScriptProvider, rewardedSsvProvider];

export const getProvider = (id) => PROVIDERS.find((provider) => provider.id === id) ?? null;

export const listProviders = () =>
  PROVIDERS.map(({ id, name, description, implemented, isConfigured, supports }) => ({ id, name, description, implemented, configured: isConfigured(), supports }));
