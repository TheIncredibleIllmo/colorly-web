'use client';

import { useTranslations } from 'next-intl';
import { PrimeReactContext } from 'primereact/api';
import { Button } from 'primereact/button';
import { useContext, useSyncExternalStore } from 'react';
import { THEME_LINK_ID, THEME_STORAGE_KEY, themeName, type ThemeMode } from './theme';

// The theme in use is the <html data-theme> the boot script and the toggle set.
function subscribeToTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

const currentTheme = (): ThemeMode => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

export function ThemeToggle() {
  const t = useTranslations('nav');
  const { changeTheme } = useContext(PrimeReactContext);
  const mode = useSyncExternalStore(subscribeToTheme, currentTheme, () => 'light' as ThemeMode);

  const toggle = () => {
    const next: ThemeMode = mode === 'light' ? 'dark' : 'light';
    changeTheme?.(themeName(mode), themeName(next), THEME_LINK_ID, () => {
      document.documentElement.dataset.theme = next;
      localStorage.setItem(THEME_STORAGE_KEY, next);
    });
  };

  const label = mode === 'light' ? t('themeToDark') : t('themeToLight');
  return (
    <Button text rounded icon={mode === 'light' ? 'pi pi-moon' : 'pi pi-sun'} aria-label={label} title={label} onClick={toggle} />
  );
}
