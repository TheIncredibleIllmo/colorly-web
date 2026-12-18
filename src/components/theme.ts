// Light and dark are the .dark class on <html>, which switches the CSS variables in globals.css. The choice is kept on
// this device only. See docs/frontend/ui-styling-strategy.md ("Theming").
export type ThemeMode = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'colorly-theme';

/** Runs before the page paints, so a dark-theme visitor never sees a light flash. */
export const themeBootScript = `try{if(localStorage.getItem('${THEME_STORAGE_KEY}')==='dark')document.documentElement.classList.add('dark')}catch(e){}`;

export const currentTheme = (): ThemeMode => (document.documentElement.classList.contains('dark') ? 'dark' : 'light');

export function applyTheme(mode: ThemeMode) {
  document.documentElement.classList.toggle('dark', mode === 'dark');
  localStorage.setItem(THEME_STORAGE_KEY, mode);
}
