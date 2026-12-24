import { describe, expect, it } from 'vitest';
import { ratioTotal } from '@/features/recipes/lib/recipeSchema';
import { partsToRatios, toRecipeMixIngredients } from './mixMath';

describe('partsToRatios', () => {
  it('converts equal and unequal parts into two-decimal ratios summing to exactly 1.00', () => {
    expect(partsToRatios([1, 1])).toEqual([0.5, 0.5]);
    expect(partsToRatios([2, 1])).toEqual([0.67, 0.33]);
    expect(partsToRatios([1, 1, 1])).toEqual([0.34, 0.33, 0.33]);
    expect(partsToRatios([1, 1, 1, 1, 1, 1])).toEqual([0.17, 0.17, 0.17, 0.17, 0.16, 0.16]);

    for (const sample of [
      [1, 2, 3],
      [3, 5, 7, 11],
      [1, 20, 20, 20, 20, 20],
      [19, 17, 13, 11, 7, 3],
    ]) {
      const ratios = partsToRatios(sample);
      expect(ratios).toHaveLength(sample.length);
      expect(ratioTotal(ratios)).toBe(1);
      for (const ratio of ratios) {
        expect(ratio).toBeGreaterThanOrEqual(0.01);
        expect(ratio).toBeLessThanOrEqual(1);
        expect(Math.round(ratio * 100)).toBeCloseTo(ratio * 100, 9);
      }
    }
  });

  it('returns an empty list when given no parts', () => {
    expect(partsToRatios([])).toEqual([]);
  });
});

describe('toRecipeMixIngredients', () => {
  it('maps paint ids and parts to recipe prefill entries', () => {
    expect(toRecipeMixIngredients([{ paintId: 7, parts: 2 }, { paintId: 8, parts: 1 }])).toEqual([
      { paintId: 7, ratio: 0.67 },
      { paintId: 8, ratio: 0.33 },
    ]);
  });
});
