import { describe, expect, it } from 'vitest';
import { brandInitials, paintName, paintSubtitle } from './display';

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

describe('brandInitials', () => {
  it('takes up to three letters from a single-word brand name', () => {
    expect(brandInitials('Vallejo')).toBe('VAL');
    expect(brandInitials('AK')).toBe('AK');
    expect(brandInitials('A')).toBe('A');
  });

  it('takes the first letter of each word up to three letters for multi-word names', () => {
    expect(brandInitials('Green Stuff World')).toBe('GSW');
    expect(brandInitials('Monument Hobbies')).toBe('MH');
    expect(brandInitials('Ammo by Mig Jimenez')).toBe('ABM');
    expect(brandInitials('Two-Thin-Coats')).toBe('TTC');
  });

  it('returns an empty string for blank names', () => {
    expect(brandInitials('   ')).toBe('');
  });
});
