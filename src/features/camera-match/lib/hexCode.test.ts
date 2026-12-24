import { describe, expect, it } from 'vitest';
import { hexOf, normalizeHex, parseHex } from './hexCode';

describe('hexOf', () => {
  it('writes each channel as two upper-case hex digits', () => {
    expect(hexOf({ r: 161, g: 178, b: 195 })).toBe('#A1B2C3');
  });

  it('keeps leading zeros, so black and dark greys keep six digits', () => {
    expect(hexOf({ r: 0, g: 0, b: 0 })).toBe('#000000');
    expect(hexOf({ r: 5, g: 10, b: 15 })).toBe('#050A0F');
  });

  it('rounds and clamps a channel that is out of range', () => {
    expect(hexOf({ r: 254.6, g: -3, b: 300 })).toBe('#FF00FF');
  });
});

describe('normalizeHex and parseHex', () => {
  it('accepts six hex digits with or without a leading # and upper-cases them', () => {
    expect(normalizeHex('a1b2c3')).toBe('#A1B2C3');
    expect(normalizeHex(' #050a0f ')).toBe('#050A0F');
    expect(parseHex('a1b2c3')).toEqual({ r: 161, g: 178, b: 195 });
    expect(parseHex('#000000')).toEqual({ r: 0, g: 0, b: 0 });
  });

  it('rejects short, long, non-hex and blank values', () => {
    for (const bad of [null, undefined, '', '   ', '#fff', '12345', '1234567', '#GGGGGG', '##112233']) {
      expect(normalizeHex(bad)).toBeNull();
      expect(parseHex(bad)).toBeNull();
    }
  });
});
