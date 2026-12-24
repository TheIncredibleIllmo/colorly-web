// Defaults for the paints feature.

/** The search box answers at once; the list follows once typing pauses this long. */
export const SEARCH_DELAY_MS = 300;
export const MAX_SEARCH_LENGTH = 64;
export const MAX_CATEGORY_LENGTH = 200;

export const PAGE_SIZE = 20; // the API keeps only pages of this size in its server cache

/** A brand with at least this many categories gets a box to search them (fewer fit on the screen at once). */
export const CATEGORY_SEARCH_MIN = 8;

/** Skeleton placeholders shown while a list loads. */
export const PAINT_LIST_SKELETON_ROWS = 6;
export const BRAND_GRID_SKELETON_TILES = 4;
export const CATEGORY_SKELETON_TILES = 4;

/** Preview colors a category tile shows in its strip. */
export const CATEGORY_SWATCH_LIMIT = 5;

/** Maximum letters shown in a brand's initials fallback when it has no logo. */
export const BRAND_INITIALS_MAX = 3;

/** The most pots of one paint a person can record (the API refuses more). */
export const MAX_POT_QUANTITY = 999;

/** Maximum paints shown per color harmony role in the paint detail dialog. */
export const HARMONY_MATCH_COUNT = 3;
