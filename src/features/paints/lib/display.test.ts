import { describe, expect, it } from 'vitest';
import { paintName, paintSubtitle } from './display';

describe('paintName', () => {
  it('uses the Spanish name only in Spanish, and only when there is one', () => {
    expect(paintName({ name: 'White', nameEs: 'Blanco' }, 'es')).toBe('Blanco');
    expect(paintName({ name: 'White', nameEs: 'Blanco' }, 'en')).toBe('White');
    expect(paintName({ name: 'Leadbelcher', nameEs: null }, 'es')).toBe('Leadbelcher');
  });
});

describe('paintSubtitle', () => {
  it('leaves out what the paint does not have', () => {
    expect(paintSubtitle({ brand: 'Citadel', category: null, brandCode: '21-03' })).toBe('Citadel · 21-03');
    expect(paintSubtitle({ brand: 'AK' })).toBe('AK');
  });
});
