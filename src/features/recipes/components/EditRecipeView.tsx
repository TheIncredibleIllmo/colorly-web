'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';
import { paintName } from '@/features/paints/lib/display';
import { useRecipe } from '../api/useRecipes';
import type { RecipeForm } from '../lib/recipeSchema';
import { RecipeFormView } from './RecipeFormView';

/** Loads a recipe, then shows the form filled in. The form starts from its first values only, so it mounts once they are here. */
export function EditRecipeView({ recipeId }: { recipeId: number }) {
  const t = useTranslations('recipes');
  const locale = useLocale();
  const recipe = useRecipe(recipeId);
  if (recipe.isPending) return <Skeleton className="h-48" />;
  if (recipe.isError || !recipe.data) return <p className="py-10 text-center text-muted-foreground">{t('notFound')}</p>;
  const initial: RecipeForm = {
    name: recipe.data.name,
    description: recipe.data.description ?? '',
    ingredients: [...recipe.data.ingredients].sort((a, b) => a.order - b.order).map((ingredient) => ({
      paintId: ingredient.paintId,
      label: paintName(ingredient.paint, locale),
      hexCode: ingredient.paint.hexCode ?? null,
      ratio: ingredient.ratio,
    })),
  };
  return <RecipeFormView recipeId={recipeId} initial={initial} />;
}
