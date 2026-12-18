// Light and dark are two PrimeReact theme stylesheets swapped on one <link>. The choice is kept on this device only.
// See docs/frontend/ui-styling-strategy.md ("Theming").
export type ThemeMode = 'light' | 'dark';

export const THEME_LINK_ID = 'theme-link';
export const THEME_STORAGE_KEY = 'colorly-theme';

export const themeName = (mode: ThemeMode) => `lara-${mode}-indigo`;
export const themeHref = (mode: ThemeMode) => `/themes/${themeName(mode)}/theme.css`;

/** Runs before the page paints, so a dark-theme visitor never sees a light flash. */
export const themeBootScript = `try{if(localStorage.getItem('${THEME_STORAGE_KEY}')==='dark'){document.getElementById('${THEME_LINK_ID}').href='${themeHref('dark')}';document.documentElement.dataset.theme='dark'}}catch(e){}`;
