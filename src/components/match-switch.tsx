'use client';

import { useTranslations } from 'next-intl';
import { ROUTES } from '@/config/routes';
import { SectionSwitch } from './section-switch';

type Section = 'match' | 'wheel';

/** Two-part segmented switch shared by Match and Color wheel, so both stay under the Match bottom-bar tab. */
export function MatchSwitch({ active }: { active: Section }) {
  const t = useTranslations('nav');
  return (
    <SectionSwitch
      ariaLabel={t('matchViews')}
      testId="match-switch"
      items={[
        { href: ROUTES.match, label: t('match'), active: active === 'match', testId: 'switch-match' },
        { href: ROUTES.colorWheel, label: t('colorWheel'), active: active === 'wheel', testId: 'switch-color-wheel' },
      ]}
    />
  );
}
