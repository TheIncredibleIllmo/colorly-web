import { type NextRequest, NextResponse } from 'next/server';
import createMiddleware from 'next-intl/middleware';
import { REQUEST_PATH_HEADER } from './config/constants';
import { routing } from './i18n/routing';

const addLocale = createMiddleware(routing);

// Adds the locale prefix (from the NEXT_LOCALE cookie or Accept-Language) and keeps it. Next.js 16 calls this file proxy.
// It also tells the page its own address, which a layout cannot read: AuthGate sends it to /login to come back to.
export default function proxy(request: NextRequest): NextResponse {
  const { pathname, searchParams } = request.nextUrl;
  const query = new URLSearchParams(searchParams);
  query.delete('_rsc'); // Next.js's own parameter
  request.headers.set(REQUEST_PATH_HEADER, query.size > 0 ? `${pathname}?${query}` : pathname);
  return addLocale(request);
}

export const config = {
  // Everything except Next.js internals and files with an extension (themes, icons).
  matcher: '/((?!api|_next|_vercel|.*\\..*).*)',
};
