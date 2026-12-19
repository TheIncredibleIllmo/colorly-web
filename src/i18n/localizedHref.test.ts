import { describe, expect, it, vi } from 'vitest';
import { localizedHref } from './localizedHref';

// next-intl's getPathname adds the `/{locale}` prefix (and drops a trailing slash); its own module needs Next to load.
vi.mock('./navigation', () => ({
  getPathname: ({ href, locale }: { href: string; locale: string }) => (href === '/' ? `/${locale}` : `/${locale}${href}`),
}));

describe('localizedHref', () => {
  it('prefixes the page with the language', () => {
    expect(localizedHref('/explore', '', 'es')).toBe('/es/explore');
    expect(localizedHref('/favorites', '', 'en')).toBe('/en/favorites');
  });

  it('keeps the filters, with or without the leading question mark', () => {
    expect(localizedHref('/explore/paints', 'brandId=1&q=azul', 'es')).toBe('/es/explore/paints?brandId=1&q=azul');
    expect(localizedHref('/explore/paints', '?brandId=1', 'en')).toBe('/en/explore/paints?brandId=1');
  });

  it('works for the home page', () => {
    expect(localizedHref('/', '', 'es')).toBe('/es');
  });
});
