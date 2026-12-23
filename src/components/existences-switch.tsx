'use client';

import { useTranslations } from 'next-intl';
import { ROUTES } from '@/config/routes';
import { Link } from '@/i18n/navigation';

type Section = 'existences' | 'shopping-list';

/** Two-part segmented switch shared by Existences and Shopping list, so both stay under one bottom-bar tab. */
export function ExistencesSwitch({ active }: { active: Section }) {
  const t = useTranslations('nav');
  const linkClass = (current: boolean) =>
    `inline-flex flex-1 items-center justify-center rounded-md px-3 py-1.5 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${
      current ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
    }`;

  return (
    <nav
      aria-label={t('existencesViews')}
      className="inline-flex w-full max-w-sm rounded-lg bg-muted p-1"
      data-testid="existences-switch"
    >
      <Link
        href={ROUTES.existences}
        aria-current={active === 'existences' ? 'page' : undefined}
        className={linkClass(active === 'existences')}
        data-testid="switch-existences"
      >
        {t('existences')}
      </Link>
      <Link
        href={ROUTES.shoppingList}
        aria-current={active === 'shopping-list' ? 'page' : undefined}
        className={linkClass(active === 'shopping-list')}
        data-testid="switch-shopping-list"
      >
        {t('shoppingList')}
      </Link>
    </nav>
  );
}
