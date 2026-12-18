import { describe, expect, it } from 'vitest';
import { dominantColor, HoldStillError } from './extractColor';

/** RGBA bytes for pixels of the given colors. */
const frame = (...pixels: [number, number, number][]) => Uint8ClampedArray.from(pixels.flatMap(([r, g, b]) => [r, g, b, 255]));
const fill = (count: number, color: [number, number, number]) => Array.from({ length: count }, () => color);

describe('dominantColor', () => {
  it('reads a flat color exactly, not the corner of its color group', () => {
    const color = dominantColor([frame(...fill(50, [154, 17, 21])), frame(...fill(50, [154, 17, 21]))]);
    expect(color).toEqual({ r: 154, g: 17, b: 21 });
  });

  it('ignores glare and shadow pixels that fall in other color groups', () => {
    const pixels = [...fill(80, [200, 40, 40]), ...fill(10, [255, 255, 255]), ...fill(10, [10, 10, 10])];
    expect(dominantColor([frame(...pixels)])).toEqual({ r: 200, g: 40, b: 40 });
  });

  it('averages the real pixels of the winning group', () => {
    // 100 and 104 share a group (top 4 bits), so the answer is their mean.
    const color = dominantColor([frame(...fill(10, [100, 0, 0]), ...fill(10, [104, 0, 0]))]);
    expect(color).toEqual({ r: 102, g: 0, b: 0 });
  });

  it('asks to hold still when the frames disagree by more than 12 levels', () => {
    expect(() => dominantColor([frame(...fill(20, [100, 100, 100])), frame(...fill(20, [120, 100, 100]))])).toThrow(HoldStillError);
  });

  it('accepts frames that differ by 12 or less', () => {
    expect(() => dominantColor([frame(...fill(20, [100, 100, 100])), frame(...fill(20, [112, 100, 100]))])).not.toThrow();
  });

  it('refuses when there is nothing to read', () => {
    expect(() => dominantColor([])).toThrow('No pixels');
  });
});
