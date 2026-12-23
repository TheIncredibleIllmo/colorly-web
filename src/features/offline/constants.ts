/** Where the saved lists are kept on this device. */
export const OFFLINE_STORAGE_KEY = 'colorly-offline-lists';
/** Saved lists older than this are thrown away: as long as a sign-in lasts (SESSION_MAX_MS). */
export const OFFLINE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
/** Opening the app again within this time does not read the lists again. */
export const OFFLINE_REFRESH_MS = 10 * 60 * 1000;
/** After a change (a paint added, a pot bought) the lists are saved again once things have been quiet this long. */
export const OFFLINE_SAVE_DELAY_MS = 3_000;
/** The most the API gives in one page. */
export const OFFLINE_PAGE_SIZE = 100;
/** At most this many paints of each list are saved, so a huge list costs neither the API nor the device much. */
export const OFFLINE_MAX_ROWS = 2_000;
/** What the service worker (public/sw.js) is asked to do. */
export const SAVE_OFFLINE_PAGES = 'save-offline-pages';
