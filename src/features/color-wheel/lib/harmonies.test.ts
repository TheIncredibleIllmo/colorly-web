import { describe, expect, it } from 'vitest';
import { HARMONY_TYPES, harmonyColors } from './harmonies';
import { wheelOfHex } from './painterWheel';

const hexes = (hex: string, type: (typeof HARMONY_TYPES)[number]) => harmonyColors(wheelOfHex(hex)!, type).map((color) => color.hex);

describe('harmonyColors', () => {
  it('starts every palette with the base color', () => {
    for (const type of HARMONY_TYPES) expect(hexes('#9A1115', type)[0]).toBe('#9A1115');
  });

  it('turns the base round the painter\'s wheel', () => {
    expect(hexes('#9A1115', 'complementary')).toEqual(['#9A1115', '#119A38']);
    expect(hexes('#9A1115', 'triadic')).toEqual(['#9A1115', '#9A9911', '#11659A']);
    expect(hexes('#9A1115', 'analogous')).toEqual(['#9A1115', '#93119A', '#9A3711']);
    expect(hexes('#9A1115', 'splitComplementary')).toHaveLength(3);
    expect(hexes('#9A1115', 'tetradic')[2]).toBe('#119A38');
  });

  it('gives the shades from the deepest shadow to the highlight', () => {
    expect(harmonyColors(wheelOfHex('#808080')!, 'shades').map(({ role, hex }) => [role, hex])).toEqual([
      ['base', '#808080'], ['deepShadow', '#333333'], ['shadow', '#5A5A5A'], ['light', '#A0A0A0'], ['highlight', '#C0C0C0'],
    ]);
  });
});
