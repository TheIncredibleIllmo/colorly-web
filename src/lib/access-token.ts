import type { Session } from 'next-auth';
import { getSession } from 'next-auth/react';
import { TOKEN_RENEW_BEFORE_MS, UNREADABLE_TOKEN_TTL_MS } from '@/config/constants';
import { singleFlight } from './single-flight';

/**
 * The access token, kept in this tab's memory. Asking /api/auth/session before every call to the API added a trip to the
 * server to each one, and a call failed when that trip did. The server is asked again shortly before the token ends, and
 * after the API refuses it. Browser only: on the server this would be shared between people.
 */
let known: { token: string | null; until: number } | undefined;

/** When the token ends, from its own `exp`. */
function endOf(token: string): number {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number };
    if (payload.exp) return payload.exp * 1000;
  } catch {
    // Not a readable token: trust it for a short time only.
  }
  return Date.now() + UNREADABLE_TOKEN_TTL_MS + TOKEN_RENEW_BEFORE_MS;
}

/** What the session says now: signed in with this token, or signed out (null). SessionToken calls it on every change. */
export function rememberSession(session: Session | null): string | null {
  const token = session?.accessToken && !session.error ? session.accessToken : null;
  known = { token, until: token ? endOf(token) - TOKEN_RENEW_BEFORE_MS : Date.now() + UNREADABLE_TOKEN_TTL_MS };
  return token;
}

/** Drops the token, so the next call asks the session again. */
export function forgetAccessToken() {
  known = undefined;
}

export async function accessToken(): Promise<string | null> {
  if (known && Date.now() < known.until) return known.token;
  return singleFlight('session', async () => rememberSession(await getSession()));
}
