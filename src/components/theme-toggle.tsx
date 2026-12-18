'use client';

import { MoonIcon, SunIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/button';
import { applyTheme, currentTheme, type ThemeMode } from './theme';

// The theme in use is the <html> class the boot script and the toggle set.
function subscribeToTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  return () => observer.disconnect();
}

export function ThemeToggle() {
  const t = useTranslations('nav');
  const mode = useSyncExternalStore(subscribeToTheme, currentTheme, () => 'light' as ThemeMode);
  const label = mode === 'light' ? t('themeToDark') : t('themeToLight');

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      onClick={() => applyTheme(mode === 'light' ? 'dark' : 'light')}
    >
      {mode === 'light' ? <MoonIcon /> : <SunIcon />}
    </Button>
  );
}
