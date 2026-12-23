'use client';

import { useTranslations } from 'next-intl';
import { ROUTES } from '@/config/routes';
import { SectionSwitch } from './section-switch';

type Section = 'existences' | 'shopping-list';

/** Two-part segmented switch shared by Existences and Shopping list, so both stay under one bottom-bar tab. */
export function ExistencesSwitch({ active }: { active: Section }) {
  const t = useTranslations('nav');
  return (
    <SectionSwitch
      ariaLabel={t('existencesViews')}
      testId="existences-switch"
      items={[
        { href: ROUTES.existences, label: t('existences'), active: active === 'existences', testId: 'switch-existences' },
        { href: ROUTES.shoppingList, label: t('shoppingList'), active: active === 'shopping-list', testId: 'switch-shopping-list' },
      ]}
    />
  );
}
