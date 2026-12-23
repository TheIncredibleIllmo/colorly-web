import { afterEach, describe, expect, it, vi } from 'vitest';
import { mediaUrl } from './media-url';

describe('mediaUrl', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('has nothing for no address', () => {
    expect(mediaUrl(null)).toBeUndefined();
    expect(mediaUrl('')).toBeUndefined();
  });

  it('leaves a picture hosted elsewhere alone', () => {
    expect(mediaUrl('https://example.test/logo.svg')).toBe('https://example.test/logo.svg');
    expect(mediaUrl('https://other.blob.core.windows.net/something-else/a.webp')).toBe('https://other.blob.core.windows.net/something-else/a.webp');
  });

  it('reads Azure storage through the API, because the account is private', () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.example.test');

    expect(mediaUrl('https://stcolorly1.blob.core.windows.net/avatars/u/x-sm.webp')).toBe('https://api.example.test/api/v1/media/avatars/u/x-sm.webp');
  });

  it('reads the local emulator through the API, whatever port it had', () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.example.test');

    expect(mediaUrl('http://127.0.0.1:62840/devstoreaccount1/brand-logos/1/a.webp')).toBe('https://api.example.test/api/v1/media/brand-logos/1/a.webp');
    expect(mediaUrl('http://localhost:10000/devstoreaccount1/avatars/u/x-sm.webp')).toBe('https://api.example.test/api/v1/media/avatars/u/x-sm.webp');
  });
});
