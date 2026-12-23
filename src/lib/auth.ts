import NextAuth from 'next-auth';
import type { JWT } from 'next-auth/jwt';
import Credentials from 'next-auth/providers/credentials';
import MicrosoftEntraID from 'next-auth/providers/microsoft-entra-id';
import { SignJWT } from 'jose';
import { ADMIN_ROLE, API_USER_SCOPE, E2E_TOKEN_TTL_SECONDS, SESSION_MAX_MS } from '@/config/constants';
import { assertNoTestSignInOnAzure } from './server-guard';
import { singleFlight } from './single-flight';

declare module 'next-auth' {
  interface Session {
    accessToken?: string;
    error?: 'RefreshAccessTokenError';
    isAdmin: boolean;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    accessToken?: string;
    refreshToken?: string;
    expiresAt?: number;
    signedInAt?: number;
    isAdmin?: boolean;
    error?: 'RefreshAccessTokenError';
  }
}

// ---- Entra External ID (the real sign-in) --------------------------------------------------------------------------
// Entra External ID uses {tenant}.ciamlogin.com for its OIDC issuer claim (`iss`). Setting ENTRA_SUBDOMAIN (e.g.
// `colorlydev`, or a custom Front Door host like `sso.colorly.dev`) overrides only the browser-visible authorize URL
// so users never see the raw tenant GUID in the address bar, while OIDC discovery and token validation stay on `issuer`.
const TENANT = process.env.ENTRA_TENANT_ID ?? '';
const ENTRA_BASE = `https://${TENANT}.ciamlogin.com/${TENANT}`;
const API_SCOPE = process.env.ENTRA_API_SCOPE ?? `api://colorly-api/${API_USER_SCOPE}`;

export function entraAuthorizationUrl(tenantId: string, subdomain?: string): string | undefined {
  const value = subdomain?.trim();
  if (!value || !tenantId) return undefined;
  const host = value.includes('.') ? value : `${value}.ciamlogin.com`;
  return `https://${host}/${tenantId}/oauth2/v2.0/authorize`;
}

const ENTRA_AUTHORIZE_URL = entraAuthorizationUrl(TENANT, process.env.ENTRA_SUBDOMAIN);

// ---- The test sign-in (Playwright) ---------------------------------------------------------------------------------
// With E2E_SIGNING_KEY set, a "credentials" provider signs a person in with no Microsoft page, and the app mints the
// access token itself with the same key the API's Development build trusts (colorly-api: E2E:SigningKey). On Azure both
// apps refuse to start with it. See docs/e2e-testing.md.
const E2E_KEY = process.env.E2E_SIGNING_KEY ?? '';
const E2E_ISSUER = 'colorly-e2e';
export const E2E_PROVIDER_ID = 'e2e';

assertNoTestSignInOnAzure();
if (E2E_KEY && process.env.ENTRA_CLIENT_ID) {
  throw new Error('E2E_SIGNING_KEY and ENTRA_CLIENT_ID are both set. Use one: the test sign-in replaces Entra.');
}

async function mintE2EToken(userId: string, name: string, isAdmin: boolean) {
  const claims: Record<string, unknown> = { oid: userId, scp: API_USER_SCOPE, name };
  if (isAdmin) claims.roles = [ADMIN_ROLE];
  return new SignJWT(claims)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer(E2E_ISSUER)
    .setIssuedAt()
    .setExpirationTime(`${E2E_TOKEN_TTL_SECONDS}s`)
    .sign(new TextEncoder().encode(E2E_KEY));
}

const providers = E2E_KEY
  ? [
      Credentials({
        id: E2E_PROVIDER_ID,
        credentials: { userId: {}, name: {}, role: {} },
        authorize: (credentials) => {
          const userId = String(credentials?.userId ?? '');
          if (!userId) return null;
          return { id: userId, name: String(credentials?.name ?? userId), email: `${userId}@example.test`, role: String(credentials?.role ?? '') };
        },
      }),
    ]
  : [
      MicrosoftEntraID({
        clientId: process.env.ENTRA_CLIENT_ID,
        clientSecret: process.env.ENTRA_CLIENT_SECRET,
        issuer: `${ENTRA_BASE}/v2.0`,
        // offline_access is what makes Entra issue a refresh token at all.
        authorization: {
          ...(ENTRA_AUTHORIZE_URL ? { url: ENTRA_AUTHORIZE_URL } : {}),
          params: { scope: `openid profile email offline_access ${API_SCOPE}` },
        },
      }),
    ];

/** Whether the access token's payload says the person is an Admin (the Entra `roles` claim). */
export function tokenIsAdmin(accessToken: string | undefined): boolean {
  if (!accessToken) return false;
  try {
    const payload = JSON.parse(Buffer.from(accessToken.split('.')[1], 'base64url').toString('utf8')) as { roles?: string[] };
    return payload.roles?.includes(ADMIN_ROLE) ?? false;
  } catch {
    return false;
  }
}

// One refresh per person at a time, however many of their tabs ask at once: the key is their own refresh token, so nobody
// can receive someone else's session. See docs/token-refresh-strategy.md.
async function refreshAccessToken(token: JWT): Promise<JWT> {
  const { refreshToken } = token;
  if (!refreshToken) return { ...token, error: 'RefreshAccessTokenError' as const };
  return singleFlight(refreshToken, async () => {
    try {
      const response = await fetch(`${ENTRA_BASE}/oauth2/v2.0/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: process.env.ENTRA_CLIENT_ID ?? '',
          client_secret: process.env.ENTRA_CLIENT_SECRET ?? '',
          grant_type: 'refresh_token',
          refresh_token: refreshToken,
        }),
      });
      const refreshed = await response.json();
      if (!response.ok) throw refreshed;
      return {
        ...token,
        accessToken: refreshed.access_token as string,
        expiresAt: Date.now() + (refreshed.expires_in as number) * 1000,
        refreshToken: (refreshed.refresh_token as string | undefined) ?? refreshToken,
        isAdmin: tokenIsAdmin(refreshed.access_token as string),
        error: undefined,
      };
    } catch {
      return { ...token, error: 'RefreshAccessTokenError' as const };
    }
  });
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  session: { strategy: 'jwt', maxAge: SESSION_MAX_MS / 1000 },
  trustHost: true,
  callbacks: {
    async jwt({ token, account, user }) {
      if (user && E2E_KEY) {
        const isAdmin = (user as { role?: string }).role === ADMIN_ROLE;
        const accessToken = await mintE2EToken(user.id ?? 'e2e-user', user.name ?? 'E2E user', isAdmin);
        return { ...token, accessToken, isAdmin, signedInAt: Date.now(), expiresAt: Date.now() + E2E_TOKEN_TTL_SECONDS * 1000 };
      }
      if (account) {
        // Only on the sign-in itself. expires_at is in seconds; stored in ms.
        return {
          ...token,
          accessToken: account.access_token,
          refreshToken: account.refresh_token,
          expiresAt: (account.expires_at ?? 0) * 1000,
          signedInAt: Date.now(),
          isAdmin: tokenIsAdmin(account.access_token),
        };
      }
      if (Date.now() - (token.signedInAt ?? 0) > SESSION_MAX_MS) return { ...token, error: 'RefreshAccessTokenError' as const };
      if (Date.now() < (token.expiresAt ?? 0)) return token;
      return E2E_KEY ? { ...token, error: 'RefreshAccessTokenError' as const } : refreshAccessToken(token);
    },
    session({ session, token }) {
      session.accessToken = token.accessToken;
      session.error = token.error;
      session.isAdmin = token.isAdmin ?? false;
      return session;
    },
  },
});
