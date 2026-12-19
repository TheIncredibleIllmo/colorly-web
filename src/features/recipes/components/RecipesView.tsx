'use client';

import { LoaderCircleIcon, PlusIcon, TriangleAlertIcon } from 'lucide-react';
import { useFormatter, useNow, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/config/routes';
import { LoadError } from '@/features/paints/components/LoadError';
import { Swatch } from '@/features/paints/components/Swatch';
import { Link } from '@/i18n/navigation';
import { useRecipes } from '../api/useRecipes';
import { CARD_SWATCH_COUNT } from '../constants';

/** My Recipes: the signed-in person's own recipes, newest first. See docs/mvp-mockup-spec.md, screen 3. */
export function RecipesView() {
  const t = useTranslations('recipes');
  const format = useFormatter();
  const now = useNow();
  const recipes = useRecipes();
  const items = recipes.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <section className="flex flex-col gap-4" data-testid="recipes-view">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-lg font-semibold">{t('title')}</h1>
        <Button id="create-recipe-button" nativeButton={false} render={<Link href={ROUTES.recipeNew} />} data-testid="new-recipe">
          <PlusIcon data-icon="inline-start" />
          {t('new')}
        </Button>
      </div>

      {recipes.isError && <LoadError onRetry={() => recipes.refetch()} />}
      {recipes.isPending ? (
        <div className="flex flex-col gap-2">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-24" />)}</div>
      ) : items.length === 0 && !recipes.isError ? (
        <div className="flex flex-col items-center gap-3 py-10 text-center" data-testid="recipes-empty">
          <p className="text-muted-foreground">{t('empty')}</p>
          <Button nativeButton={false} render={<Link href={ROUTES.recipeNew} />}>{t('createFirst')}</Button>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((recipe) => (
            <li key={recipe.id}>
              <Link href={ROUTES.recipe(recipe.id)} data-testid="recipe-card" className="block">
                <Card className="transition-colors hover:bg-muted/50">
                  <CardContent className="flex flex-col gap-2">
                    <span className="font-medium">{recipe.name}</span>
                    <span className="flex items-center gap-1">
                      {recipe.swatches.slice(0, CARD_SWATCH_COUNT).map((hex, index) => <Swatch key={index} hex={hex} size="1rem" />)}
                      <span className="ml-1 text-sm text-muted-foreground">{t('ingredientCount', { count: recipe.ingredientCount })}</span>
                    </span>
                    {recipe.missingIngredients > 0 && (
                      <span className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400" data-testid="recipe-missing">
                        <TriangleAlertIcon className="size-3.5" aria-hidden />
                        {t('missingCard', { count: recipe.missingIngredients })}
                      </span>
                    )}
                    <span className="text-xs text-muted-foreground">
                      {t('edited', { when: format.relativeTime(new Date(recipe.updatedAt ?? recipe.createdAt), now) })}
                    </span>
                  </CardContent>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {recipes.hasNextPage && (
        <Button className="self-center" variant="outline" size="lg" disabled={recipes.isFetchingNextPage} onClick={() => recipes.fetchNextPage()}>
          {recipes.isFetchingNextPage && <LoaderCircleIcon data-icon="inline-start" className="animate-spin" />}
          {t('loadMore')}
        </Button>
      )}
    </section>
  );
}
