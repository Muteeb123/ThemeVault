import 'server-only';

const intEnv = (name, fallback, min, max) => {
  const value = Number.parseInt(process.env[name] ?? '', 10);
  return Number.isInteger(value) ? Math.min(max, Math.max(min, value)) : fallback;
};

/** Server-side download settings (read per call so tests can vary env). */
export function downloadSettings() {
  return {
    ttlSeconds: intEnv('DOWNLOAD_TOKEN_TTL_SECONDS', 300, 5, 3600),
    windowMinutes: intEnv('DOWNLOAD_RATE_WINDOW_MINUTES', 10, 1, 1440),
    perIp: intEnv('DOWNLOAD_RATE_LIMIT_PER_IP', 10, 1, 10000),
    perIpPerTheme: intEnv('DOWNLOAD_RATE_LIMIT_PER_THEME', 5, 1, 10000),
  };
}
