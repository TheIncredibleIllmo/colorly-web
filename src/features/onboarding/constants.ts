export const TOUR_NAME = 'mainTour';
/** localStorage key of the "tour seen" flag. */
export const ONBOARDING_STORAGE_KEY = 'colorlyb:onboarding';
/** Wait for the page to settle before the first card, so it points at the finished layout. */
export const TOUR_START_DELAY_MS = 800;
/** The top bar's link ids and the bottom bar's: the tour points at whichever one is on screen. */
export const navLinkId = (key: string) => `${key}-nav`;
export const navTabId = (key: string) => `${key}-nav-tab`;
