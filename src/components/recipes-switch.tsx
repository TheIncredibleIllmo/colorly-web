'use client';

import { useTranslations } from 'next-intl';
import { ROUTES } from '@/config/routes';
import { SectionSwitch } from './section-switch';

type Section = 'recipes' | 'projects' | 'mix';

/** Three-part segmented switch shared by Recipes, Projects and Mix, so all stay under the Recipes bottom-bar tab. */
export function RecipesSwitch({ active }: { active: Section }) {
  const t = useTranslations('nav');
  return (
    <SectionSwitch
      ariaLabel={t('recipesViews')}
      testId="recipes-switch"
      items={[
        { href: ROUTES.recipes, label: t('recipes'), active: active === 'recipes', testId: 'switch-recipes' },
        { href: ROUTES.projects, label: t('projects'), active: active === 'projects', testId: 'switch-projects' },
        { href: ROUTES.mix, label: t('mix'), active: active === 'mix', testId: 'switch-mix' },
      ]}
    />
  );
}
