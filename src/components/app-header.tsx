'use client';

import { useTranslations } from 'next-intl';
import { Suspense } from 'react';
import { ROUTES } from '@/config/routes';
import { Link, usePathname } from '@/i18n/navigation';
import { AccountMenu } from './account-menu';
import { LocaleSwitcher } from './locale-switcher';
import { NAV_ITEMS } from './main-nav';
import { ThemeToggle } from './theme-toggle';

/** The top bar on every screen. On the login page it has no navigation tabs (docs/mvp-mockup-spec.md, screen 15). */
export function AppHeader() {
  const t = useTranslations();
  const pathname = usePathname();
  const onLogin = pathname === ROUTES.login;
  return (
    <header className="sticky top-0 z-10 flex items-center gap-4 border-b bg-background/95 px-4 py-2 backdrop-blur">
      <Link href={ROUTES.explore} className="font-heading text-lg font-semibold">
        {t('common.appName')}
      </Link>
      {onLogin ? (
        <div className="flex-1" />
      ) : (
        <nav aria-label={t('nav.mainNav')} className="hidden flex-1 gap-4 text-sm md:flex">
          {NAV_ITEMS.map(({ href, labelKey, icon: Icon, testId }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                data-testid={testId}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 hover:text-foreground ${active ? 'font-medium text-foreground' : 'text-muted-foreground'}`}
              >
                <Icon className="size-4" aria-hidden />
                {t(`nav.${labelKey}`)}
              </Link>
            );
          })}
        </nav>
      )}
      <ThemeToggle />
      <Suspense>
        <LocaleSwitcher />
      </Suspense>
      <AccountMenu />
    </header>
  );
}
