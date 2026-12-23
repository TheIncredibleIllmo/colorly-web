import { z } from 'zod';
import {
  MAX_RECIPE_DESCRIPTION_LENGTH, MAX_RECIPE_INGREDIENTS, MAX_RECIPE_NAME_LENGTH, RATIO_DECIMALS,
} from '../constants';

const SCALE = 10 ** RATIO_DECIMALS;
/** A ratio in whole hundredths, so adding them is exact (0.1 + 0.2 is not 0.3 in floating point). */
const hundredths = (ratio: number) => Math.round(ratio * SCALE);

export const ingredientSchema = z.object({
  paintId: z.number().int().positive(),
  /** What the form shows for the paint; not sent to the API. */
  label: z.string(),
  hexCode: z.string().nullable(),
  ratio: z.number('ratioRequired').gt(0, 'ratioRange').max(1, 'ratioRange')
    .refine((ratio) => Math.abs(ratio * SCALE - hundredths(ratio)) < 1e-9, 'ratioDecimals'),
});

export const recipeSchema = z.object({
  name: z.string().trim().min(1, 'nameRequired').max(MAX_RECIPE_NAME_LENGTH, 'nameTooLong'),
  description: z.string().max(MAX_RECIPE_DESCRIPTION_LENGTH, 'descriptionTooLong'),
  ingredients: z.array(ingredientSchema).min(1, 'ingredientsRequired').max(MAX_RECIPE_INGREDIENTS, 'ingredientsTooMany'),
}).refine((recipe) => recipe.ingredients.reduce((sum, i) => sum + hundredths(i.ratio || 0), 0) === SCALE, {
  path: ['ingredients'],
  message: 'ratiosSum',
});

export type RecipeForm = z.infer<typeof recipeSchema>;

/** The ratios' sum, for the "adds up to 1.00" hint under the list. */
export function ratioTotal(ratios: (number | undefined)[]): number {
  return ratios.reduce<number>((sum, ratio) => sum + hundredths(Number.isFinite(ratio) ? (ratio as number) : 0), 0) / SCALE;
}

/** Validates a paint id from the query string as a positive whole number. */
export function parsePrefillPaintId(value: string | null): number | undefined {
  if (!value || !/^\d+$/.test(value)) return undefined;
  const id = Number(value);
  return id > 0 && Number.isSafeInteger(id) ? id : undefined;
}

export type PrefillIngredient = { paintId: number; ratio?: number };

/**
 * Parses the `paintId` query parameter for `/recipes/new`: either one paint (`7`) or a comma-separated list of
 * `paintId:ratio` entries (`7:0.67,8:0.33`). Rejects the whole parameter if any entry is invalid or repeated.
 */
export function parsePrefillIngredients(value: string | null): PrefillIngredient[] {
  if (!value) return [];
  const parts = value.split(',');
  if (parts.length === 0 || parts.length > MAX_RECIPE_INGREDIENTS) return [];
  const seen = new Set<number>();
  const parsed: PrefillIngredient[] = [];
  for (const part of parts) {
    if (!/^\d+(?::\d+(?:\.\d{1,2})?)?$/.test(part)) return [];
    const [idText, ratioText] = part.split(':');
    const paintId = parsePrefillPaintId(idText);
    if (paintId === undefined || seen.has(paintId)) return [];
    seen.add(paintId);
    if (ratioText !== undefined) {
      const ratio = Number(ratioText);
      if (!Number.isFinite(ratio) || ratio <= 0 || ratio > 1 || Math.abs(ratio * SCALE - hundredths(ratio)) >= 1e-9) return [];
      parsed.push({ paintId, ratio });
    } else {
      parsed.push({ paintId });
    }
  }
  return parsed;
}

/** The body of POST /recipes and PUT /recipes/{id}: the order is the row's position. */
export function toRequest(form: RecipeForm) {
  return {
    name: form.name.trim(),
    description: form.description.trim() || null,
    ingredients: form.ingredients.map((ingredient, order) => ({ paintId: ingredient.paintId, ratio: ingredient.ratio, order })),
  };
}
