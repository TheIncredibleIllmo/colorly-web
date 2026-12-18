// The app's routes without the locale prefix, which `@/i18n/navigation` adds. Build every link from here.

export const ROUTES = {
  explore: '/explore',
  exploreBrand: (slug: string) => `/explore/${slug}`,
  explorePaints: '/explore/paints',
  login: '/login',
  match: '/match',
  recipes: '/recipes',
  recipeNew: '/recipes/new',
  recipe: (id: number) => `/recipes/${id}`,
  recipeEdit: (id: number) => `/recipes/${id}/edit`,
  existences: '/existences',
  favorites: '/favorites',
  admin: '/admin',
  account: '/account',
} as const;

/** The paint list for a brand, optionally one of its categories. */
export const brandPaintsRoute = (brandId: number, category?: string) =>
  `${ROUTES.explorePaints}?brandId=${brandId}${category ? `&category=${encodeURIComponent(category)}` : ''}`;

/** The paint list for a search text. */
export const searchPaintsRoute = (q: string) => `${ROUTES.explorePaints}?q=${encodeURIComponent(q)}`;
