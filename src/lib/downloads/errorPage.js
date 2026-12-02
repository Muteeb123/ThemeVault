import 'server-only';
import { siteConfig } from '@/config/site';

const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

const TITLES = {
  used: 'This download link was already used',
  expired: 'This download link has expired',
  invalid: 'This download link is not valid',
  unavailable: 'This theme is not available right now',
  file_missing: 'This file is not available right now',
};

/** Minimal, self-contained HTML page for failed download links (no scripts, noindex). */
export function downloadErrorHtml({ reason, message, theme }) {
  const title = TITLES[reason] ?? 'Download unavailable';
  const back = theme ? `/themes/${encodeURIComponent(theme.slug)}` : '/themes';
  const backLabel = theme ? `Back to ${escape(theme.title)}` : 'Browse themes';
  const hint = reason === 'used' || reason === 'expired' ? 'Each link works once and expires after 5 minutes. Go back to the theme and click Download to get a fresh link.' : 'Go back to the theme page and try again later.';
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow">
<title>${escape(title)} · ${escape(siteConfig.name)}</title>
<style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f7fafa;color:#0f172a;font:16px/1.6 'Segoe UI',system-ui,-apple-system,sans-serif;padding:24px}
main{max-width:460px;background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:32px}
h1{font-size:1.375rem;line-height:1.3;margin:0 0 8px}p{margin:0 0 12px;color:#566578}
a{display:inline-block;margin-top:8px;padding:10px 16px;border-radius:8px;background:#10756c;color:#fff;text-decoration:none;font-weight:600}
a:hover{background:#0d5f58}a:focus-visible{outline:2px solid #10756c;outline-offset:2px}
</style></head>
<body><main><h1>${escape(title)}</h1><p>${escape(message)}</p><p>${escape(hint)}</p><a href="${back}">${backLabel}</a></main></body></html>`;
}
