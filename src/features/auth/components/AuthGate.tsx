import { headers } from 'next/headers';
import { connection } from 'next/server';
import type { ReactNode } from 'react';
import { REQUEST_PATH_HEADER } from '@/config/constants';
import { ROUTES } from '@/config/routes';
import { redirect } from '@/i18n/navigation';
import { auth } from '@/lib/auth';

/**
 * Server-side guard for the signed-in screens: no session (or one whose refresh failed) goes to /login, which comes back to
 * this page afterwards. `adminOnly` also sends a signed-in non-Admin back to Explore. The API enforces both anyway; this
 * keeps people off empty screens.
 */
export async function AuthGate({ locale, adminOnly = false, children }: { locale: string; adminOnly?: boolean; children: ReactNode }) {
  await connection(); // the session is read per request: Auth.js draws random values, which must not run while the page is prerendered
  const session = await auth();
  if (!session?.user || session.error) {
    const callbackUrl = (await headers()).get(REQUEST_PATH_HEADER); // set by proxy.ts
    redirect({ href: { pathname: ROUTES.login, query: callbackUrl ? { callbackUrl } : {} }, locale });
  } else if (adminOnly && !session.isAdmin) redirect({ href: ROUTES.explore, locale });
  return children;
}
