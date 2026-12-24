import { describe, expect, it } from 'vitest';
import { parsePrefillIngredients, parsePrefillPaintId, ratioTotal, recipeSchema, toRequest } from './recipeSchema';

const ingredient = (paintId: number, ratio: number) => ({ paintId, label: `Paint ${paintId}`, hexCode: '#FF0000', ratio });
const recipe = (...ingredients: ReturnType<typeof ingredient>[]) => ({ name: 'Flesh', description: '', ingredients });
const messages = (input: unknown) => {
  const result = recipeSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
};

describe('recipeSchema', () => {
  it('accepts ratios that add up to 1', () => expect(messages(recipe(ingredient(1, 0.7), ingredient(2, 0.3)))).toEqual([]));
  it('adds in hundredths, so 0.1 + 0.2 + 0.7 is exactly 1', () => expect(messages(recipe(ingredient(1, 0.1), ingredient(2, 0.2), ingredient(3, 0.7)))).toEqual([]));
  it('refuses ratios that do not add up to 1', () => expect(messages(recipe(ingredient(1, 0.5), ingredient(2, 0.3)))).toContain('ratiosSum'));
  it('refuses a ratio of 0 or above 1', () => {
    expect(messages(recipe(ingredient(1, 0), ingredient(2, 1)))).toContain('ratioRange');
    expect(messages(recipe(ingredient(1, 1.5)))).toContain('ratioRange');
  });
  it('refuses more than two decimals', () => expect(messages(recipe(ingredient(1, 0.333), ingredient(2, 0.667)))).toContain('ratioDecimals'));
  it('needs a name and one to twenty ingredients', () => {
    expect(messages({ ...recipe(ingredient(1, 1)), name: '  ' })).toContain('nameRequired');
    expect(messages(recipe())).toContain('ingredientsRequired');
    const twentyOne = Array.from({ length: 21 }, (_, i) => ingredient(i + 1, 0.01));
    expect(messages(recipe(...twentyOne))).toContain('ingredientsTooMany');
  });
  it('limits the name to 128 characters and the description to 1024', () => {
    expect(messages({ ...recipe(ingredient(1, 1)), name: 'x'.repeat(129) })).toContain('nameTooLong');
    expect(messages({ ...recipe(ingredient(1, 1)), description: 'x'.repeat(1025) })).toContain('descriptionTooLong');
  });
});

describe('ratioTotal', () => {
  it('is exact in hundredths and ignores blanks', () => {
    expect(ratioTotal([0.1, 0.2, 0.7])).toBe(1);
    expect(ratioTotal([0.5, undefined, Number.NaN])).toBe(0.5);
  });
});

describe('toRequest', () => {
  it('trims, turns a blank description into null and numbers the rows from 0', () => {
    expect(toRequest({ name: ' Flesh ', description: '  ', ingredients: [ingredient(5, 0.6), ingredient(9, 0.4)] })).toEqual({
      name: 'Flesh', description: null, ingredients: [{ paintId: 5, ratio: 0.6, order: 0 }, { paintId: 9, ratio: 0.4, order: 1 }],
    });
  });
});

describe('parsePrefillPaintId', () => {
  it('accepts positive whole numbers and rejects anything else', () => {
    expect(parsePrefillPaintId('42')).toBe(42);
    for (const bad of [null, '', '0', '-3', '1.5', 'abc', '99999999999999999999']) {
      expect(parsePrefillPaintId(bad)).toBeUndefined();
    }
  });
});

describe('parsePrefillIngredients', () => {
  it('parses a single paint id and a mix of up to 6 paints with ratios', () => {
    expect(parsePrefillIngredients('42')).toEqual([{ paintId: 42 }]);
    expect(parsePrefillIngredients('7:0.67,8:0.33')).toEqual([
      { paintId: 7, ratio: 0.67 },
      { paintId: 8, ratio: 0.33 },
    ]);
    expect(parsePrefillIngredients('1:0.17,2:0.17,3:0.17,4:0.17,5:0.16,6:0.16')).toEqual([
      { paintId: 1, ratio: 0.17 },
      { paintId: 2, ratio: 0.17 },
      { paintId: 3, ratio: 0.17 },
      { paintId: 4, ratio: 0.17 },
      { paintId: 5, ratio: 0.16 },
      { paintId: 6, ratio: 0.16 },
    ]);
  });

  it('rejects malformed entries, out-of-range ratios, extra decimals and duplicate paints', () => {
    for (const bad of [null, '', '-5', '7:0', '7:1.5', '7:0.333', '7:0.5,7:0.5', '7:abc', '7,']) {
      expect(parsePrefillIngredients(bad)).toEqual([]);
    }
  });
});
