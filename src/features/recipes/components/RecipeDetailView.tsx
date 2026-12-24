'use client';

import { ArrowLeftIcon, CheckIcon, ImageDownIcon, LoaderCircleIcon, PencilIcon, ShoppingCartIcon, TriangleAlertIcon, Trash2Icon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/config/routes';
import { useExploreBrands } from '@/features/paints/api/useExploreBrands';
import { LoadError } from '@/features/paints/components/LoadError';
import { Swatch } from '@/features/paints/components/Swatch';
import { paintName } from '@/features/paints/lib/display';
import { useAddFromRecipes } from '@/features/shopping-list/api/useShoppingList';
import { Link, useRouter } from '@/i18n/navigation';
import { useConvertRecipe, useDeleteRecipe, useFeatureFlags, useRecipe } from '../api/useRecipes';
import { RATIO_DECIMALS, RECIPE_CARD_BRAND_MARK } from '../constants';
import { renderRecipeCardBlob, shareOrDownloadRecipeCard } from '../lib/renderRecipeCard';

const CONVERSION_FLAG = 'RecipeConversion.Enabled';

/** One recipe: its ingredients, Edit, Delete (after a confirmation) and, when the flag is on, Convert to another brand. */
export function RecipeDetailView({ recipeId }: { recipeId: number }) {
  const t = useTranslations('recipes');
  const locale = useLocale();
  const router = useRouter();
  const recipe = useRecipe(recipeId);
  const remove = useDeleteRecipe();
  const addMissing = useAddFromRecipes();
  const flags = useFeatureFlags();
  const brands = useExploreBrands();
  const convert = useConvertRecipe();
  const [targetBrandId, setTargetBrandId] = useState('');
  const [savingPicture, setSavingPicture] = useState(false);

  if (recipe.isPending) return <Skeleton className="h-48" />;
  if (recipe.isError || !recipe.data) {
    return <p className="py-10 text-center text-muted-foreground" data-testid="recipe-not-found">{t('notFound')}</p>;
  }
  const { data } = recipe;
  const ingredients = [...data.ingredients].sort((a, b) => a.order - b.order);
  const hasMissing = ingredients.some((ingredient) => !ingredient.inExistences);
  const percent = (ratio: number) => `${Math.round(ratio * 100)}%`;

  const confirmDelete = async () => {
    try {
      await remove.mutateAsync(recipeId);
      router.push(ROUTES.recipes);
    } catch {
      toast.error(t('deleteError'));
    }
  };

  const saveAsPicture = async () => {
    setSavingPicture(true);
    try {
      const blob = await renderRecipeCardBlob({
        name: data.name,
        predictedHex: data.predictedHex ?? null,
        ingredients: ingredients.map((ingredient) => ({
          name: paintName(ingredient.paint, locale),
          brand: ingredient.paint.brand,
          brandCode: ingredient.paint.brandCode ?? null,
          hexCode: ingredient.paint.hexCode ?? null,
          ratio: ingredient.ratio,
        })),
        estimatedMixLabel: t('estimatedMix'),
        footerText: RECIPE_CARD_BRAND_MARK,
      });
      await shareOrDownloadRecipeCard(blob, data.name);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      toast.error(t('savePictureError'));
    } finally {
      setSavingPicture(false);
    }
  };

  return (
    <section className="mx-auto flex max-w-2xl flex-col gap-5" data-testid="recipe-detail">
      <Link href={ROUTES.recipes} className="inline-flex items-center gap-1.5 self-start text-sm text-muted-foreground hover:text-foreground" data-testid="back-to-recipes">
        <ArrowLeftIcon className="size-4" aria-hidden />
        {t('backToRecipes')}
      </Link>
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-lg font-semibold" data-testid="recipe-title">{data.name}</h1>
        {data.description && <p className="text-sm text-muted-foreground">{data.description}</p>}
      </div>

      {data.predictedHex && (
        <div className="flex flex-wrap items-center gap-4 rounded-lg border p-3" data-testid="estimated-mix">
          <div className="flex items-center gap-3">
            <Swatch hex={data.predictedHex} size="lg" label={data.predictedHex} />
            <div className="flex flex-col">
              <span className="text-sm font-medium">{t('estimatedMix')}</span>
              <span className="text-xs text-muted-foreground tabular-nums">{data.predictedHex}</span>
            </div>
          </div>
          {ingredients.length > 0 && (
            <div className="flex items-center gap-1.5" aria-hidden>
              {ingredients.map((ingredient) => (
                <Swatch key={ingredient.paintId} hex={ingredient.paint.hexCode} size="sm" />
              ))}
            </div>
          )}
        </div>
      )}

      {data.missingIngredients > 0 && (
        <Alert data-testid="missing-ingredients">
          <TriangleAlertIcon aria-hidden />
          <AlertDescription>
            {ingredients.length === 0 ? t('missingAll') : t('missingSome', { count: data.missingIngredients })}
          </AlertDescription>
        </Alert>
      )}
      {ingredients.length === 0 && data.missingIngredients === 0 && <p className="text-sm text-muted-foreground">{t('noIngredients')}</p>}

      <ol className="flex flex-col gap-2">
        {ingredients.map((ingredient) => (
          <li key={ingredient.paintId} className="flex items-center gap-3 rounded-lg border p-2" data-testid="recipe-ingredient">
            <Swatch hex={ingredient.paint.hexCode} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{paintName(ingredient.paint, locale)}</span>
              <span className="block text-xs text-muted-foreground">{ingredient.paint.brand}</span>
            </span>
            <Badge
              variant={ingredient.inExistences ? 'success' : 'secondary'}
              data-testid={ingredient.inExistences ? 'ingredient-owned' : 'ingredient-missing'}
            >
              {ingredient.inExistences && <CheckIcon aria-hidden />}
              {ingredient.inExistences ? t('haveIt') : t('dontHaveIt')}
            </Badge>
            <span className="text-sm tabular-nums" title={ingredient.ratio.toFixed(RATIO_DECIMALS)}>{percent(ingredient.ratio)}</span>
          </li>
        ))}
      </ol>

      {hasMissing && (
        <Button
          variant="outline"
          className="self-start"
          disabled={addMissing.isPending}
          onClick={() => addMissing.mutate(recipeId)}
          data-testid="add-missing-to-shopping-list"
        >
          {addMissing.isPending ? (
            <LoaderCircleIcon data-icon="inline-start" className="animate-spin" aria-hidden />
          ) : (
            <ShoppingCartIcon data-icon="inline-start" aria-hidden />
          )}
          {t('addMissingToShoppingList')}
        </Button>
      )}

      <div className="flex flex-wrap gap-2">
        <Button nativeButton={false} render={<Link href={ROUTES.recipeEdit(recipeId)} />} data-testid="edit-recipe">
          <PencilIcon data-icon="inline-start" />
          {t('edit')}
        </Button>
        <Button variant="outline" disabled={savingPicture} onClick={() => void saveAsPicture()} data-testid="save-recipe-picture">
          {savingPicture ? (
            <LoaderCircleIcon data-icon="inline-start" className="animate-spin" aria-hidden />
          ) : (
            <ImageDownIcon data-icon="inline-start" aria-hidden />
          )}
          {t('saveAsPicture')}
        </Button>
        <AlertDialog>
          <AlertDialogTrigger render={<Button variant="outline" data-testid="delete-recipe" />}>
            <Trash2Icon data-icon="inline-start" />
            {t('delete')}
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t('deleteTitle', { name: data.name })}</AlertDialogTitle>
              <AlertDialogDescription>{t('deleteBody')}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
              <Button variant="destructive" disabled={remove.isPending} onClick={confirmDelete} data-testid="confirm-delete">
                {remove.isPending && <LoaderCircleIcon data-icon="inline-start" className="animate-spin" />}
                {t('delete')}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      {flags.data?.[CONVERSION_FLAG] && (
        <div className="flex flex-col gap-3 rounded-lg border p-3" data-testid="convert-panel">
          <h2 className="text-sm font-medium">{t('convertTitle')}</h2>
          <div className="flex items-center gap-2">
            <select
              aria-label={t('targetBrand')}
              className="h-8 min-w-0 flex-1 rounded-lg border border-input bg-transparent px-2 text-sm dark:bg-input/30"
              value={targetBrandId}
              onChange={(event) => setTargetBrandId(event.target.value)}
              data-testid="convert-brand"
            >
              <option value="">{t('targetBrand')}</option>
              {(brands.data ?? []).filter((brand) => brand.paintCount > 0).map((brand) => (
                <option key={brand.id} value={brand.id}>{brand.name}</option>
              ))}
            </select>
            <Button disabled={!targetBrandId || convert.isPending || ingredients.length === 0} onClick={() => convert.mutate({ id: recipeId, targetBrandId: Number(targetBrandId) })} data-testid="convert-go">
              {convert.isPending && <LoaderCircleIcon data-icon="inline-start" className="animate-spin" />}
              {t('convert')}
            </Button>
          </div>
          {convert.isError && <LoadError onRetry={() => convert.mutate({ id: recipeId, targetBrandId: Number(targetBrandId) })} />}
          {convert.data && (
            <div className="flex flex-col gap-2" data-testid="convert-result">
              <p className="text-sm text-muted-foreground">
                {convert.data.isComplete ? t('convertedComplete', { brand: convert.data.targetBrand }) : t('convertedPartial', { brand: convert.data.targetBrand })}
                {convert.data.hasPoorMatch && ` ${t('convertedPoor')}`}
              </p>
              <ol className="flex flex-col gap-2">
                {convert.data.ingredients.map((row) => (
                  <li key={row.order} className="flex flex-wrap items-center gap-2 text-sm" data-testid="converted-row">
                    <span className="flex min-w-0 flex-1 items-center gap-2">
                      <Swatch hex={row.originalPaint.hexCode} />
                      <span className="min-w-0 flex-1 truncate">{paintName(row.originalPaint, locale)}</span>
                    </span>
                    <span aria-hidden>→</span>
                    {row.equivalentPaint ? (
                      <span className="flex min-w-0 flex-1 items-center gap-2">
                        <Swatch hex={row.equivalentPaint.hexCode} />
                        <span className="min-w-0 flex-1 truncate">{row.equivalentPaint.name}</span>
                        <span className="shrink-0 text-xs text-muted-foreground">{t('confidence', { value: row.confidence ?? 0 })}</span>
                      </span>
                    ) : (
                      <span className="flex-1 text-muted-foreground">{t('noEquivalent')}</span>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
