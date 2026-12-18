import { useTranslations } from 'next-intl';
import { Suspense } from 'react';
import { Link } from '@/i18n/navigation';
import { LocaleSwitcher } from './locale-switcher';
import { ThemeToggle } from './theme-toggle';

/** The top bar on every screen. Match, Recipes, Existences and Favorites join Explore as they are built. */
export function AppHeader() {
  const t = useTranslations();
  return (
    <header className="app-header flex align-items-center gap-3 px-3 py-2">
      <Link href="/explore" className="app-logo font-bold text-xl no-underline">
        {t('common.appName')}
      </Link>
      <nav className="flex gap-3 flex-1">
        <Link href="/explore" className="no-underline">
          <i className="pi pi-compass mr-1" aria-hidden />
          {t('nav.explore')}
        </Link>
      </nav>
      <ThemeToggle />
      <Suspense>
        <LocaleSwitcher />
      </Suspense>
    </header>
  );
}
