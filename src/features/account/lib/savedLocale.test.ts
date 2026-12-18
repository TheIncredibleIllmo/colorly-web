import { describe, expect, it } from 'vitest';
import { localeToApply } from './savedLocale';

describe('localeToApply', () => {
  it('returns the saved language when it differs from the current one', () => {
    expect(localeToApply('es', 'en')).toBe('es');
  });
  it('returns null when it already shows', () => {
    expect(localeToApply('es', 'es')).toBeNull();
  });
  it('ignores a language the app does not have, or none', () => {
    expect(localeToApply('fr', 'en')).toBeNull();
    expect(localeToApply(undefined, 'en')).toBeNull();
  });
});
