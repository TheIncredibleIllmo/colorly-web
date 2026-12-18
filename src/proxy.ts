import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

// Adds the locale prefix (from the NEXT_LOCALE cookie or Accept-Language) and keeps it. Next.js 16 calls this file proxy.
export default createMiddleware(routing);

export const config = {
  // Everything except Next.js internals and files with an extension (themes, icons).
  matcher: '/((?!api|_next|_vercel|.*\\..*).*)',
};
