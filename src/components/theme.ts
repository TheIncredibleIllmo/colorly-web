// Light and dark are the .dark class on <html>, which switches the CSS variables in globals.css. The choice is kept on
// this device only. See docs/ui-styling-strategy.md ("Theming").
import { THEME_COLORS, THEME_STORAGE_KEY } from '@/config/constants';

export type ThemeMode = 'light' | 'dark';

const themeColorMeta = 'meta[name="theme-color"]';

/**
 * Runs before the page paints, so a dark-theme visitor never sees a light flash. The browser's own bars take their
 * color from the theme-color tag, which may come after this script, so it is set once the page is read.
 */
export const themeBootScript = `try{if(localStorage.getItem('${THEME_STORAGE_KEY}')==='dark'){document.documentElement.classList.add('dark');document.addEventListener('DOMContentLoaded',function(){var m=document.querySelector('${themeColorMeta}');if(m)m.content='${THEME_COLORS.dark}'})}}catch(e){}`;

export const currentTheme = (): ThemeMode => (document.documentElement.classList.contains('dark') ? 'dark' : 'light');

export function applyTheme(mode: ThemeMode) {
  document.documentElement.classList.toggle('dark', mode === 'dark');
  localStorage.setItem(THEME_STORAGE_KEY, mode);
  document.querySelector(themeColorMeta)?.setAttribute('content', THEME_COLORS[mode]);
}
