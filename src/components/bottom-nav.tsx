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
    // Fixed interactive row height inside a safe-area-padded shell: the tap targets stay constant (never clipped by
    // Safari's collapsed bottom bar or home indicator, and never double-padded when the safe-area inset applies).
    <nav
      aria-label={t('mainNav')}
      className="fixed inset-x-0 bottom-0 z-10 transform-gpu border-t bg-background pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] md:hidden"
    >
      <div className="grid h-(--bottom-nav-height) grid-cols-5">
        {NAV_ITEMS.map(({ href, labelKey, icon: Icon, testId }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              id={navTabId(labelKey)}
              data-testid={`${testId}-tab`}
              aria-current={active ? 'page' : undefined}
              className={`flex h-full min-w-0 flex-col items-center justify-center gap-0.5 text-xs leading-4 ${active ? 'font-medium text-foreground' : 'text-muted-foreground'}`}
            >
              <Icon className="size-5 shrink-0" aria-hidden />
              <span className="max-w-full truncate px-0.5">{t(labelKey)}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
