import { describe, expect, it } from 'vitest';
import { RECIPE_CARD_HEIGHT, RECIPE_CARD_WIDTH } from '../constants';
import {
  computeRecipeCardLayout,
  formatIngredientMeta,
  recipeCardFileName,
  truncateText,
} from './recipeCardLayout';

const makeIngredient = (index: number, count: number) => ({
  name: `Paint ${index + 1}`,
  brand: 'Vallejo',
  brandCode: `70.${900 + index}`,
  hexCode: '#336699',
  ratio: 1 / count,
});

describe('computeRecipeCardLayout', () => {
  it('always produces a 1080x1350 card and omits the mix swatch when predictedHex is null', () => {
    const withMix = computeRecipeCardLayout({
      name: 'Warm Flesh',
      predictedHex: '#D89B82',
      ingredients: [makeIngredient(0, 2), makeIngredient(1, 2)],
      estimatedMixLabel: 'Estimated mix',
      footerText: 'Colorly',
    });

    expect(withMix.width).toBe(RECIPE_CARD_WIDTH);
    expect(withMix.height).toBe(RECIPE_CARD_HEIGHT);
    expect(withMix.mixSwatch).not.toBeNull();
    expect(withMix.mixSwatch?.hex).toBe('#D89B82');
    expect(withMix.rows[0].share.text).toBe('50%');
    expect(withMix.rows[0].meta.text).toBe('Vallejo · 70.900');

    const withoutMix = computeRecipeCardLayout({
      name: 'No Mix',
      predictedHex: null,
      ingredients: [makeIngredient(0, 1)],
      estimatedMixLabel: 'Estimated mix',
      footerText: 'Colorly',
    });

    expect(withoutMix.mixSwatch).toBeNull();
    expect(withoutMix.rows[0].y).toBeLessThan(withMix.rows[0].y);
  });

  it('fits up to 20 ingredients cleanly without overlapping rows or colliding with the footer', () => {
    for (const count of [1, 5, 10, 20]) {
      const layout = computeRecipeCardLayout({
        name: `Recipe with ${count}`,
        predictedHex: '#AA5533',
        ingredients: Array.from({ length: count }, (_, index) => makeIngredient(index, count)),
        estimatedMixLabel: 'Estimated mix',
        footerText: 'Colorly',
      });

      expect(layout.rows).toHaveLength(count);
      for (let i = 0; i < layout.rows.length; i += 1) {
        const row = layout.rows[i];
        expect(row.x).toBeGreaterThanOrEqual(0);
        expect(row.x + row.width).toBeLessThanOrEqual(RECIPE_CARD_WIDTH);
        expect(row.y + row.height).toBeLessThan(layout.footer.y - layout.footer.fontSize);
        if (i > 0) {
          const prev = layout.rows[i - 1];
          expect(row.y).toBeGreaterThan(prev.y + prev.height);
        }
      }
    }
  });
});

describe('recipe card text and file helpers', () => {
  it('cuts long names with an ellipsis and leaves short names intact', () => {
    const measure = (value: string) => value.length * 10;
    expect(truncateText('Mephiston Red', 200, measure)).toBe('Mephiston Red');
    const cut = truncateText('Super Long Miniature Paint Name That Overflows', 120, measure);
    expect(cut.endsWith('…')).toBe(true);
    expect(measure(cut)).toBeLessThanOrEqual(120);
  });

  it('builds safe PNG file names from recipe names', () => {
    expect(recipeCardFileName('Tyranid Flesh Mix')).toBe('Tyranid Flesh Mix.png');
    expect(recipeCardFileName('  Gold / Brass: NMM  ')).toBe('Gold - Brass- NMM.png');
    expect(recipeCardFileName('   ')).toBe('recipe.png');
  });

  it('formats brand and optional code cleanly', () => {
    expect(formatIngredientMeta('Citadel', '21-03')).toBe('Citadel · 21-03');
    expect(formatIngredientMeta('Citadel', null)).toBe('Citadel');
  });
});
