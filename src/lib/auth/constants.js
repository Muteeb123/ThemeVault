/** Shared, non-secret auth constants (safe for proxy.js and server modules). */
export const SESSION_COOKIE = 'tv_admin_session';
export const SESSION_TTL_HOURS = 12;
export const LOGIN_PATH = '/admin/login';
export const LOCKOUT = { windowMinutes: 15, maxPerEmail: 5, maxPerIp: 20 };
