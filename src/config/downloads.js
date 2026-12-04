/**
 * Public download settings and messages (safe to import anywhere — contains no paths or secrets).
 * Token lifetime and rate limits are server-side (DOWNLOAD_* env vars, see lib/downloads/config.js).
 */
export const downloadConfig = {
  // Display only; the server enforces DOWNLOAD_TOKEN_TTL_SECONDS (default 300).
  tokenTtlMinutes: 5,
  messages: {
    unavailableTitle: 'File not found',
    unavailable: 'File not found. This theme is currently unavailable for download. Please try again later.',
    error: 'We could not prepare this download right now. Please try again in a moment.',
    rateLimitedTitle: 'Please wait a moment',
    rateLimited: 'You have started several downloads in a short time. Please wait a few minutes and try again.',
    preparing: 'Preparing your secure download…',
    preparingAd: 'Loading a short ad…',
    adRequired: 'We could not confirm the ad for this download. Please start the download again and let the short ad finish.',
    adExpired: 'The ad step timed out. Please start the download again.',
    noAdTitle: 'No ads available',
    noAd: 'No ads are available right now. You can continue straight to your download.',
    started: 'Your download has started. If nothing happens, try again — each link works once and expires after 5 minutes.',
  },
};
