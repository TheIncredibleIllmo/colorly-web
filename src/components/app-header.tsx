'use client';

import { ShieldIcon } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { Suspense } from 'react';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';
import { navLinkId } from '@/features/onboarding/constants';
import { Link, usePathname } from '@/i18n/navigation';
import { AccountMenu } from './account-menu';
import { LocaleSwitcher } from './locale-switcher';
import { isNavItemActive, NAV_ITEMS } from './main-nav';
import { ThemeToggle } from './theme-toggle';

/** The top bar on every screen. On the login page it has no navigation tabs (docs/mvp-mockup-spec.md, screen 15). */
export function AppHeader() {
  const t = useTranslations();
  const pathname = usePathname();
  const onLogin = pathname === ROUTES.login;
  const isAdmin = useSession().data?.isAdmin === true;
  const onAdmin = pathname === ROUTES.admin || pathname.startsWith(`${ROUTES.admin}/`);
  return (
    <header className="sticky top-0 z-10 flex h-[calc(var(--header-height)+env(safe-area-inset-top))] items-center gap-2 border-b bg-background/95 pt-[env(safe-area-inset-top)] pr-[calc(env(safe-area-inset-right)+1rem)] pl-[calc(env(safe-area-inset-left)+1rem)] backdrop-blur">
      <Link href={ROUTES.explore} className="font-heading text-lg font-semibold">
        {t('common.appName')}
      </Link>
      {onLogin ? (
        <div className="flex-1" />
      ) : (
        <nav aria-label={t('nav.mainNav')} className="ml-4 hidden flex-1 gap-4 text-sm md:flex">
          {NAV_ITEMS.map(({ href, labelKey, icon: Icon, testId }) => {
            const active = isNavItemActive(href, pathname);
            return (
              <Link
                key={href}
                href={href}
                id={navLinkId(labelKey)}
                data-testid={testId}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 hover:text-foreground ${active ? 'font-medium text-foreground' : 'text-muted-foreground'}`}
              >
                <Icon className="size-4" aria-hidden />
                {t(`nav.${labelKey}`)}
              </Link>
            );
          })}
          {isAdmin && (
            <Link
              href={ROUTES.admin}
              data-testid="nav-admin"
              aria-current={onAdmin ? 'page' : undefined}
              className={`inline-flex items-center gap-1.5 hover:text-foreground ${onAdmin ? 'font-medium text-foreground' : 'text-muted-foreground'}`}
            >
              <ShieldIcon className="size-4" aria-hidden />
              {t('nav.admin')}
            </Link>
          )}
        </nav>
      )}
      {/* ml-auto: the tabs are hidden on a phone, so this group keeps itself at the right edge, the name at the left. */}
      <div className="ml-auto flex items-center gap-2 md:gap-4">
      {isAdmin && !onLogin && (
        // On a phone the bottom bar keeps its five tabs, so an Admin gets a shield in the header instead.
        <Button variant="ghost" size="icon" className="md:hidden" nativeButton={false} render={<Link href={ROUTES.admin} />} aria-label={t('nav.admin')} data-testid="header-admin">
          <ShieldIcon aria-hidden />
        </Button>
      )}
      <ThemeToggle />
      <Suspense>
        <LocaleSwitcher />
      </Suspense>
      <AccountMenu />
      </div>
    </header>
  );
}
