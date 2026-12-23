// Defaults for the shopping list feature.

/** Query key root for the signed-in user's shopping list. */
export const SHOPPING_LIST_QUERY_KEY = ['shopping-list'] as const;

/** Rows requested per page on the shopping list screen (matches the API default). */
export const SHOPPING_LIST_PAGE_SIZE = 50;

/** Maximum rows per page accepted by GET /users/me/shopping-list, used when exporting every page. */
export const SHOPPING_LIST_EXPORT_PAGE_SIZE = 100;

/** Skeleton placeholders shown while the shopping list loads. */
export const SHOPPING_LIST_SKELETON_ROWS = 6;
