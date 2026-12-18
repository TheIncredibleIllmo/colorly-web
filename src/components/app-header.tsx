import { CompassIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Suspense } from 'react';
import { ROUTES } from '@/config/routes';
import { Link } from '@/i18n/navigation';
import { LocaleSwitcher } from './locale-switcher';
import { ThemeToggle } from './theme-toggle';

/** The top bar on every screen. Match, Recipes, Existences and Favorites join Explore as they are built. */
export function AppHeader() {
  const t = useTranslations();
  return (
    <header className="sticky top-0 z-10 flex items-center gap-4 border-b bg-background/95 px-4 py-2 backdrop-blur">
      <Link href={ROUTES.explore} className="font-heading text-lg font-semibold">
        {t('common.appName')}
      </Link>
      <nav className="flex flex-1 gap-4 text-sm">
        <Link href={ROUTES.explore} className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground">
          <CompassIcon className="size-4" aria-hidden />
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
