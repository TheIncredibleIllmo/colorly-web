import { afterEach, describe, expect, it, vi } from 'vitest';
import { mediaUrl } from './media-url';

describe('mediaUrl', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('has nothing for no address', () => {
    expect(mediaUrl(null)).toBeUndefined();
    expect(mediaUrl('')).toBeUndefined();
  });

  it('leaves a public storage address alone', () =>
    expect(mediaUrl('https://colorly.blob.core.windows.net/brand-logos/1/a.webp')).toBe('https://colorly.blob.core.windows.net/brand-logos/1/a.webp'));

  it('reads the local emulator through the API, whatever port it had', () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.example.test');

    expect(mediaUrl('http://127.0.0.1:62840/devstoreaccount1/brand-logos/1/a.webp')).toBe('https://api.example.test/api/v1/media/brand-logos/1/a.webp');
    expect(mediaUrl('http://localhost:10000/devstoreaccount1/avatars/u/x-sm.webp')).toBe('https://api.example.test/api/v1/media/avatars/u/x-sm.webp');
  });
});
