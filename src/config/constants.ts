// App-wide defaults. A number or string that means something goes here (or in a feature's constants.ts), not inline.

/** The API's versioned base path, added to NEXT_PUBLIC_API_URL. */
export const API_BASE_PATH = '/api/v1';
/** Every call to the API gives up after this long; the screen then shows its error and a red toast. */
export const API_TIMEOUT_MS = 7_000;

/** Every toast goes away by itself after this long. */
export const TOAST_DURATION_MS = 3_000;

/** The 60 s max-age the API sends on catalog reads, see docs/architecture/caching-strategy.md in colorly-api. */
export const CATALOG_STALE_TIME_MS = 60_000;
/** A failed read is not retried: a retry would double the wait before the error shows. The screen's Retry button asks again. */
export const QUERY_RETRIES = 0;

/** Where the chosen theme is kept on this device. */
export const THEME_STORAGE_KEY = 'colorly-theme';

/** A sign-in lasts a week from the moment the person entered their password; after that they sign in again. */
export const SESSION_MAX_MS = 7 * 24 * 60 * 60 * 1000;

/** The Entra role claim value of an Admin. */
export const ADMIN_ROLE = 'Admin';

/** The test sign-in's token lifetime (see src/lib/auth.ts, E2E_SIGNING_KEY). */
export const E2E_TOKEN_TTL_SECONDS = 60 * 60;

/** The scope every API call needs; the API refuses a token without it. */
export const API_USER_SCOPE = 'access_as_user';

/** Admin screens. */
export const ADMIN_PAGE_SIZE = 25;
/** How many imports the Import tab lists per page. */
export const IMPORT_LIST_PAGE_SIZE = 10;
/** How often a running catalog import is asked for its progress. */
export const IMPORT_POLL_MS = 3000;
/** The roles the Admin can give (colorly-api: UserDtos). */
export const USER_ROLES = ['Painter', 'Admin'] as const;
export const LOGO_ACCEPT = 'image/png,image/jpeg,image/webp';
export const CATALOG_ACCEPT = '.csv,text/csv';

/** How many viewports a visitor scrolls before the "Back to top" button appears. */
export const BACK_TO_TOP_VIEWPORTS = 2;
