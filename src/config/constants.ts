// App-wide defaults. A number or string that means something goes here (or in a feature's constants.ts), not inline.

/** The API's versioned base path, added to NEXT_PUBLIC_API_URL. */
export const API_BASE_PATH = '/api/v1';
export const API_TIMEOUT_MS = 15_000;

/** The 60 s max-age the API sends on catalog reads, see docs/architecture/caching-strategy.md in colorly-api. */
export const CATALOG_STALE_TIME_MS = 60_000;
export const QUERY_RETRIES = 2;

/** Where the chosen theme is kept on this device. */
export const THEME_STORAGE_KEY = 'colorly-theme';
