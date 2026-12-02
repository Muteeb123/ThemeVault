import { downloadErrorHtml } from '@/lib/downloads/errorPage';
import { redeemDownloadToken } from '@/services/downloadService';

export const dynamic = 'force-dynamic';

const BASE_HEADERS = {
  'Cache-Control': 'no-store, private',
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

function failure(request, result) {
  const wantsJson = (request.headers.get('accept') || '').includes('application/json');
  const theme = result.theme ? { slug: result.theme.slug, title: result.theme.title } : null;
  if (wantsJson) {
    return Response.json({ ok: false, reason: result.reason, message: result.message, themeUrl: theme ? `/themes/${theme.slug}` : '/themes' }, { status: result.status, headers: BASE_HEADERS });
  }
  return new Response(downloadErrorHtml({ ...result, theme }), {
    status: result.status,
    headers: { ...BASE_HEADERS, 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'" },
  });
}

/**
 * GET /api/downloads/redeem/:token — single use. Streams the private ZIP directly
 * (no redirect to any static path). Used/expired → 410, unknown → 404.
 */
export async function GET(request, { params }) {
  const { token } = await params;
  let result;
  try {
    result = await redeemDownloadToken(token, request);
  } catch (error) {
    console.error(`[ThemeVault] Download redeem failed: ${error.message}`);
    return failure(request, { status: 500, reason: 'error', message: 'Something went wrong while preparing your download. Please try again.' });
  }
  if (!result.ok) return failure(request, result);

  if (result.delivery.kind === 'redirect') {
    // Token already consumed; the signed URL is valid for 60 seconds and is never cached or logged.
    return new Response(null, { status: 302, headers: { ...BASE_HEADERS, Location: result.delivery.url } });
  }
  return new Response(result.delivery.stream, {
    status: 200,
    headers: {
      ...BASE_HEADERS,
      'Content-Type': 'application/zip',
      'Content-Length': String(result.size),
      'Content-Disposition': `attachment; filename="${result.fileName}"`,
    },
  });
}

/** HEAD never consumes a token (link previewers, download managers). */
export function HEAD() {
  return new Response(null, { status: 405, headers: { ...BASE_HEADERS, Allow: 'GET' } });
}
