import { MIN_WATCH_BOUNDS } from './settings';

const flag = (formData, name) => formData.get(name) === 'on';

/** Validates the /admin/ads form. Only configured providers can be selected. */
export function parseAdSettingsForm(formData, providers) {
  const errors = {};
  const raw = String(formData.get('minWatchSeconds') ?? '').trim();
  const minWatchSeconds = Number(raw);
  const values = {
    adsEnabled: flag(formData, 'adsEnabled'),
    placementListing: flag(formData, 'placementListing'),
    placementDetail: flag(formData, 'placementDetail'),
    placementDownload: flag(formData, 'placementDownload'),
    requireAdForDownload: flag(formData, 'requireAdForDownload'),
    provider: String(formData.get('provider') ?? ''),
    minWatchSeconds: Number.isInteger(minWatchSeconds) ? minWatchSeconds : raw,
    testMode: flag(formData, 'testMode'),
  };

  const provider = providers.find((item) => item.id === values.provider);
  if (!provider) errors.provider = 'Choose a provider.';
  else if (!provider.configured) errors.provider = `${provider.name} is not configured yet (see .env.example).`;
  if (!Number.isInteger(minWatchSeconds) || minWatchSeconds < MIN_WATCH_BOUNDS.min || minWatchSeconds > MIN_WATCH_BOUNDS.max) {
    errors.minWatchSeconds = `Enter a whole number from ${MIN_WATCH_BOUNDS.min} to ${MIN_WATCH_BOUNDS.max}.`;
  }
  if (values.provider === 'test' && !values.testMode) errors.testMode = 'The built-in test provider always runs in test mode.';
  if (values.requireAdForDownload && !values.placementDownload) values.placementDownload = true; // requiring the ad implies showing it
  // A provider without a download format hands the download step to the Monetag Direct Link when it is configured.
  const downloadFallback = providers.find((item) => item.id === 'monetag-direct' && item.configured);
  if (provider && !provider.supports?.rewarded && values.placementDownload && !downloadFallback) {
    errors.provider = `${provider.name} has no download-step ad. Turn off the download step and "Require a verified ad" to use it.`;
  }
  return { values, errors };
}
