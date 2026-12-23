'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { LoaderCircleIcon, Trash2Icon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { RECIPE_PAINT_PARAM, ROUTES } from '@/config/routes';
import { usePaintDetails } from '@/features/paints/api/usePaintDetail';
import { Swatch } from '@/features/paints/components/Swatch';
import { paintName } from '@/features/paints/lib/display';
import type { PaintDetail } from '@/features/paints/types';
import { useRouter } from '@/i18n/navigation';
import { useSaveRecipe } from '../api/useRecipes';
import { MAX_RECIPE_DESCRIPTION_LENGTH, MAX_RECIPE_INGREDIENTS, MAX_RECIPE_NAME_LENGTH, RATIO_DECIMALS, RATIO_STEP } from '../constants';
import { parsePrefillIngredients, ratioTotal, type RecipeForm, recipeSchema, toRequest } from '../lib/recipeSchema';
import { PaintPicker } from './PaintPicker';

const EMPTY: RecipeForm = { name: '', description: '', ingredients: [] };

/** Create or edit a recipe: name, description and the ingredient rows (paint and ratio). See docs/mvp-mockup-spec.md, screen 5. */
export function RecipeFormView({ recipeId, initial = EMPTY }: { recipeId?: number; initial?: RecipeForm }) {
  const t = useTranslations('recipes');
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawPrefill = recipeId === undefined ? searchParams?.get(RECIPE_PAINT_PARAM) ?? null : null;
  const prefill = useMemo(() => parsePrefillIngredients(rawPrefill), [rawPrefill]);
  const prefillQueries = usePaintDetails(prefill.map((item) => item.paintId));
  const prefillPaints = prefillQueries.map((query) => query.data);
  const allPrefillLoaded = prefill.length > 0 && prefillPaints.every((paint): paint is PaintDetail => paint !== undefined);
  const save = useSaveRecipe(recipeId);
  const form = useForm<RecipeForm>({ resolver: zodResolver(recipeSchema), defaultValues: initial });
  const rows = useFieldArray({ control: form.control, name: 'ingredients' });
  const appliedPrefill = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!allPrefillLoaded || !rawPrefill || appliedPrefill.current === rawPrefill) return;
    appliedPrefill.current = rawPrefill;
    const existing = form.getValues('ingredients');
    const toAdd = prefill
      .map((item, index) => ({ item, paint: prefillPaints[index] }))
      .filter(({ paint }) => !existing.some((row) => row.paintId === paint.id))
      .map(({ item, paint }) => ({
        paintId: paint.id,
        label: paintName(paint, locale),
        hexCode: paint.hexCode ?? null,
        ratio: item.ratio ?? (prefill.length === 1 && existing.length === 0 ? 1 : Number.NaN),
      }));
    if (toAdd.length > 0) rows.append(toAdd);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once when every prefilled paint detail arrives
  }, [allPrefillLoaded, rawPrefill]);
  const ratios = useWatch({ control: form.control, name: 'ingredients' }).map((row) => row?.ratio);
  const total = ratioTotal(ratios);
  const errors = form.formState.errors;
  const message = (key?: string) => (key ? t(`errors.${key}` as 'errors.nameRequired') : undefined);

  const submit = form.handleSubmit(async (values) => {
    try {
      const id = await save.mutateAsync(toRequest(values));
      router.replace(ROUTES.recipe(id));
    } catch {
      toast.error(t('saveError')); // the form stays as it was
    }
  });

  return (
    <form onSubmit={submit} className="mx-auto flex max-w-2xl flex-col gap-5" data-testid="recipe-form" noValidate>
      <h1 className="font-heading text-lg font-semibold">{recipeId ? t('editTitle') : t('newTitle')}</h1>

      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t('name')}
        <Input maxLength={MAX_RECIPE_NAME_LENGTH} aria-invalid={!!errors.name} data-testid="recipe-name" {...form.register('name')} />
        {errors.name && <span className="text-sm font-normal text-destructive" role="alert">{message(errors.name.message)}</span>}
      </label>

      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t('description')}
        <textarea
          rows={3}
          maxLength={MAX_RECIPE_DESCRIPTION_LENGTH}
          className="w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm dark:bg-input/30"
          aria-invalid={!!errors.description}
          data-testid="recipe-description"
          {...form.register('description')}
        />
      </label>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-sm font-medium">{t('ingredients')}</legend>
        {rows.fields.length === 0 && <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground" data-testid="no-ingredients">{t('noIngredients')}</p>}
        <ol className="flex flex-col gap-2">
          {rows.fields.map((row, index) => (
            <li key={row.id} className="flex items-center gap-2 rounded-lg border p-2" data-testid="ingredient-row">
              <Swatch hex={row.hexCode} size="1.5rem" />
              <span className="min-w-0 flex-1 truncate text-sm">{row.label}</span>
              <Controller
                control={form.control}
                name={`ingredients.${index}.ratio`}
                render={({ field }) => (
                  <Input
                    type="number" inputMode="decimal" min={0} max={1} step={RATIO_STEP} className="w-20"
                    aria-label={t('ratioOf', { name: row.label })} aria-invalid={!!errors.ingredients?.[index]?.ratio}
                    data-testid="ingredient-ratio"
                    value={Number.isFinite(field.value) ? field.value : ''}
                    onChange={(event) => field.onChange(event.target.value === '' ? Number.NaN : Number(event.target.value))}
                    onBlur={field.onBlur}
                  />
                )}
              />
              <Button type="button" variant="ghost" size="icon-sm" aria-label={t('removeIngredient', { name: row.label })} onClick={() => rows.remove(index)} data-testid="remove-ingredient">
                <Trash2Icon aria-hidden />
              </Button>
            </li>
          ))}
        </ol>
        {rows.fields.length < MAX_RECIPE_INGREDIENTS && (
          <PaintPicker
            onPick={(paint) => rows.append({ paintId: paint.id, label: paintName(paint, locale), hexCode: paint.hexCode ?? null, ratio: rows.fields.length === 0 ? 1 : Number.NaN })}
          />
        )}
        <p className={`text-sm ${total === 1 ? 'text-muted-foreground' : 'text-warning'}`} data-testid="ratio-total" aria-live="polite">
          {t('ratioTotal', { total: total.toFixed(RATIO_DECIMALS) })}
        </p>
        {errors.ingredients && !Array.isArray(errors.ingredients) && <p className="text-sm text-destructive" role="alert">{message(errors.ingredients.message)}</p>}
        {errors.ingredients?.root && <p className="text-sm text-destructive" role="alert">{message(errors.ingredients.root.message)}</p>}
        {Array.isArray(errors.ingredients) && errors.ingredients.some((e) => e?.ratio) && <p className="text-sm text-destructive" role="alert">{message(errors.ingredients.find((e) => e?.ratio)?.ratio?.message)}</p>}
      </fieldset>

      <Button type="submit" size="lg" disabled={save.isPending} data-testid="save-recipe">
        {save.isPending && <LoaderCircleIcon data-icon="inline-start" className="animate-spin" />}
        {t('save')}
      </Button>
    </form>
  );
}
