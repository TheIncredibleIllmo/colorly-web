import { describe, expect, it } from 'vitest';
import { applyGains, calibrationHolds, gainsFromReference, referenceColor, referenceProblem, toLinear, toSrgb } from './calibration';

/** RGBA bytes for pixels of the given colors. */
const pixels = (...colors: [number, number, number][]) => Uint8ClampedArray.from(colors.flatMap(([r, g, b]) => [r, g, b, 255]));
const fill = (count: number, color: [number, number, number]) => Array.from({ length: count }, () => color);

describe('linear light', () => {
  it('round-trips every channel value', () => {
    for (let c = 0; c <= 255; c++) expect(toSrgb(toLinear(c))).toBe(c);
  });
});

describe('referenceColor', () => {
  it('reads a flat card exactly', () => {
    expect(referenceColor(pixels(...fill(100, [236, 240, 238])))).toEqual({ r: 236, g: 240, b: 238 });
  });

  it('drops the brightest and darkest 10 % so glare and shadow do not count', () => {
    // 80 card pixels, 10 glare pixels at 255 and 10 shadow pixels at 0: the trimmed mean is the card.
    const colors = [...fill(80, [230, 230, 230]), ...fill(10, [255, 255, 255]), ...fill(10, [0, 0, 0])];
    expect(referenceColor(pixels(...colors))).toEqual({ r: 230, g: 230, b: 230 });
  });

  it('returns null without pixels', () => {
    expect(referenceColor(new Uint8ClampedArray())).toBeNull();
  });
});

describe('referenceProblem', () => {
  it('accepts a neutral card in a normal light', () => {
    expect(referenceProblem({ r: 240, g: 238, b: 236 })).toBeNull();
  });

  it('says a clipped card is too bright', () => {
    expect(referenceProblem({ r: 255, g: 252, b: 250 })).toBe('too-bright');
  });

  it('says a dim card is too dark', () => {
    expect(referenceProblem({ r: 50, g: 48, b: 47 })).toBe('too-dark');
  });

  it('says a card with a strong tint does not look white', () => {
    expect(referenceProblem({ r: 240, g: 150, b: 90 })).toBe('not-white');
  });
});

describe('calibration', () => {
  it('leaves a color alone when the card is already paper white', () => {
    const gains = gainsFromReference({ r: 242, g: 242, b: 242 });
    expect(applyGains({ r: 154, g: 17, b: 21 }, gains)).toEqual({ r: 154, g: 17, b: 21 });
  });

  it('maps the card itself to paper white', () => {
    const card = { r: 230, g: 240, b: 250 };
    expect(applyGains(card, gainsFromReference(card))).toEqual({ r: 242, g: 242, b: 242 });
  });

  it('removes a warm cast: a warm card makes the same paint measure warmer, so its correction cools the paint', () => {
    const warmCard = { r: 250, g: 230, b: 190 };
    const gains = gainsFromReference(warmCard);
    const paintUnderWarmLight = { r: 200, g: 180, b: 130 };
    const corrected = applyGains(paintUnderWarmLight, gains);
    // blue comes up relative to red: the warm cast is gone
    expect(corrected.b / corrected.r).toBeGreaterThan(paintUnderWarmLight.b / paintUnderWarmLight.r);
  });
});

describe('calibrationHolds', () => {
  const madeAt = 1_000_000;

  it('holds for 10 minutes', () => {
    expect(calibrationHolds(madeAt, madeAt)).toBe(true);
    expect(calibrationHolds(madeAt, madeAt + 10 * 60 * 1000 - 1)).toBe(true);
  });

  it('lapses at 10 minutes, because the light may have changed', () => {
    expect(calibrationHolds(madeAt, madeAt + 10 * 60 * 1000)).toBe(false);
  });
});
