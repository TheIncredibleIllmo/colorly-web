// The app's routes without the locale prefix, which `@/i18n/navigation` adds. Build every link from here.

export const ROUTES = {
  explore: '/explore',
  exploreBrand: (slug: string) => `/explore/${slug}`,
  explorePaints: '/explore/paints',
  login: '/login',
  match: '/match',
  recipes: '/recipes',
  mix: '/recipes/mix',
  recipeNew: '/recipes/new',
  recipe: (id: number) => `/recipes/${id}`,
  recipeEdit: (id: number) => `/recipes/${id}/edit`,
  projects: '/projects',
  projectNew: '/projects/new',
  project: (id: number) => `/projects/${id}`,
  projectEdit: (id: number) => `/projects/${id}/edit`,
  existences: '/existences',
  shoppingList: '/shopping-list',
  favorites: '/favorites',
  admin: '/admin',
  account: '/account',
} as const;

/** The paint list for a brand, optionally one of its categories. */
export const brandPaintsRoute = (brandId: number, category?: string) =>
  `${ROUTES.explorePaints}?brandId=${brandId}${category ? `&category=${encodeURIComponent(category)}` : ''}`;

/** Query parameter used to pre-populate a new recipe with one paint or a mix (id:ratio,id:ratio). */
export const RECIPE_PAINT_PARAM = 'paintId';

/** Opens the new recipe form with a paint pre-added as the first ingredient. */
export const recipeNewWithPaintRoute = (paintId: number) =>
  `${ROUTES.recipeNew}?${RECIPE_PAINT_PARAM}=${paintId}`;

/** Opens the new recipe form pre-filled with a mix's paints and their ratios. */
export const recipeNewWithMixRoute = (ingredients: readonly { paintId: number; ratio: number }[]) =>
  `${ROUTES.recipeNew}?${RECIPE_PAINT_PARAM}=${ingredients.map((item) => `${item.paintId}:${item.ratio}`).join(',')}`;

/** Query parameter used to pre-fill "Reach a color" on /recipes/mix with a target hex (RRGGBB). */
export const MIX_HEX_PARAM = 'hex';

/** Opens Mix paints in "Reach a color" mode with a target hex pre-filled. */
export const mixWithHexRoute = (hex: string) =>
  `${ROUTES.mix}?${MIX_HEX_PARAM}=${encodeURIComponent(hex.replace(/^#/, '').toUpperCase())}`;
