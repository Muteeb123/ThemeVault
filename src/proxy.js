import { NextResponse } from 'next/server';
import { LOGIN_PATH, SESSION_COOKIE } from '@/lib/auth/constants';

/**
 * First line of defence for /admin pages: no session cookie → login page.
 * The session itself is validated against the database in the admin layout,
 * every Server Action and every admin API handler (proxy is not the only check).
 * Admin API routes are deliberately NOT matched so large uploads stream straight
 * to their handlers, which authenticate themselves.
 */
export function proxy(request) {
  const { pathname, search } = request.nextUrl;
  if (pathname === LOGIN_PATH || request.cookies.has(SESSION_COOKIE)) {
    const response = NextResponse.next();
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return response;
  }
  const url = request.nextUrl.clone();
  url.pathname = LOGIN_PATH;
  url.search = pathname === '/admin' ? '' : `?next=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/admin', '/admin/:path*'],
};
