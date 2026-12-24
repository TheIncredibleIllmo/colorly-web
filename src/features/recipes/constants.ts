// Recipe limits. They mirror the API's validator (colorly-api: RecipeFields.cs); the API has the last word.

export const MAX_RECIPE_INGREDIENTS = 20;
export const MAX_RECIPE_NAME_LENGTH = 128;
export const MAX_RECIPE_DESCRIPTION_LENGTH = 1024;
/** A ratio has at most this many decimals, and all ratios add up to 1. */
export const RATIO_DECIMALS = 2;
export const RATIO_STEP = 0.05;
/** One painter's list is short: 20 at a time with "load more". */
export const RECIPE_PAGE_SIZE = 20;
/** How many paints the ingredient picker lists for a search. */
export const PICKER_RESULT_COUNT = 8;
/** Swatch colors a recipe card shows at most before summarizing the rest as "+N". */
export const CARD_SWATCH_COUNT = 6;
/** Skeleton cards shown while the recipes list loads. */
export const RECIPE_SKELETON_COUNT = 3;
/** Dimensions of the exported recipe picture (4:5 portrait PNG). */
export const RECIPE_CARD_WIDTH = 1080;
export const RECIPE_CARD_HEIGHT = 1350;
/** Small watermark shown at the bottom of the exported recipe picture. */
export const RECIPE_CARD_BRAND_MARK = 'Colorly';
