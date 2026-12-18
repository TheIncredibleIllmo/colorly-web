'use client';

import { useTranslations } from 'next-intl';
import { ROUTES } from '@/config/routes';
import { navTabId } from '@/features/onboarding/constants';
import { Link, usePathname } from '@/i18n/navigation';
import { NAV_ITEMS } from './main-nav';

/** The phone's bottom tab bar: the same five destinations as the top bar's links. Not shown on the login page. */
export function BottomNav() {
  const t = useTranslations('nav');
  const pathname = usePathname();
  if (pathname === ROUTES.login) return null;
  return (
    <nav aria-label={t('mainNav')} className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t bg-background md:hidden">
      {NAV_ITEMS.map(({ href, labelKey, icon: Icon, testId }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            id={navTabId(labelKey)}
            data-testid={`${testId}-tab`}
            aria-current={active ? 'page' : undefined}
            className={`flex flex-col items-center gap-0.5 py-2 text-xs ${active ? 'font-medium text-foreground' : 'text-muted-foreground'}`}
          >
            <Icon className="size-5" aria-hidden />
            {t(labelKey)}
          </Link>
        );
      })}
    </nav>
  );
}
