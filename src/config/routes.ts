// The app's routes without the locale prefix, which `@/i18n/navigation` adds. Build every link from here.

export const ROUTES = {
  explore: '/explore',
  exploreBrand: (slug: string) => `/explore/${slug}`,
  explorePaints: '/explore/paints',
  login: '/login',
  match: '/match',
  colorWheel: '/match/wheel',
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

/** Query parameter selecting the initial tab on Match (scan, read, or measure). */
export const MATCH_MODE_PARAM = 'mode';

/** Opens Match on a specific tab (scan, read, or measure). */
export const matchModeRoute = (mode: 'scan' | 'read' | 'measure') =>
  `${ROUTES.match}?${MATCH_MODE_PARAM}=${mode}`;

/** Query parameter with the color the color wheel starts from (RRGGBB). */
export const WHEEL_HEX_PARAM = 'hex';

/** Opens the color wheel with a color as its base. */
export const colorWheelRoute = (hex: string) =>
  `${ROUTES.colorWheel}?${WHEEL_HEX_PARAM}=${encodeURIComponent(hex.replace(/^#/, '').toUpperCase())}`;

/** Query parameter used to start a new project with one step for each of these paints (id,id,id). */
export const PROJECT_PAINTS_PARAM = 'paints';

/** Opens the new project form with a step for each paint. */
export const projectNewWithPaintsRoute = (paintIds: readonly number[]) =>
  `${ROUTES.projectNew}?${PROJECT_PAINTS_PARAM}=${paintIds.join(',')}`;

/** Query parameter with the open photo id inside a project detail page, so Back closes the photo. */
export const PROJECT_PHOTO_PARAM = 'photo';

/** Opens a project detail page with a specific photo dialog open. */
export const projectWithPhotoRoute = (projectId: number, photoId: number) =>
  `${ROUTES.project(projectId)}?${PROJECT_PHOTO_PARAM}=${photoId}`;
