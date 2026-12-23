import { describe, expect, it, vi } from 'vitest';

vi.mock('next-auth', () => ({ default: () => ({}) }));
vi.mock('next-auth/providers/credentials', () => ({ default: () => ({}) }));
vi.mock('next-auth/providers/microsoft-entra-id', () => ({ default: () => ({}) }));

import { entraAuthorizationUrl, tokenIsAdmin } from './auth';

function fakeJwt(payload: Record<string, unknown>): string {
  const encode = (obj: Record<string, unknown>) => Buffer.from(JSON.stringify(obj)).toString('base64url');
  return `${encode({ alg: 'none', typ: 'JWT' })}.${encode(payload)}.sig`;
}

describe('entraAuthorizationUrl', () => {
  it('returns undefined when subdomain or tenant is missing', () => {
    expect(entraAuthorizationUrl('tenant-guid')).toBeUndefined();
    expect(entraAuthorizationUrl('tenant-guid', '')).toBeUndefined();
    expect(entraAuthorizationUrl('tenant-guid', '   ')).toBeUndefined();
    expect(entraAuthorizationUrl('', 'colorlydev')).toBeUndefined();
  });

  it('builds a branded ciamlogin.com authorize URL from a tenant subdomain', () => {
    expect(entraAuthorizationUrl('tenant-guid', 'colorlydev')).toBe(
      'https://colorlydev.ciamlogin.com/tenant-guid/oauth2/v2.0/authorize',
    );
  });

  it('accepts a full custom hostname directly (e.g. Entra custom URL domain)', () => {
    expect(entraAuthorizationUrl('tenant-guid', 'sso.colorly.dev')).toBe(
      'https://sso.colorly.dev/tenant-guid/oauth2/v2.0/authorize',
    );
  });
});

describe('tokenIsAdmin', () => {
  it('returns true only when the token includes the Admin role', () => {
    expect(tokenIsAdmin(undefined)).toBe(false);
    expect(tokenIsAdmin('not-a-jwt')).toBe(false);
    expect(tokenIsAdmin(fakeJwt({ roles: ['User'] }))).toBe(false);
    expect(tokenIsAdmin(fakeJwt({ roles: ['Admin'] }))).toBe(true);
  });
});
