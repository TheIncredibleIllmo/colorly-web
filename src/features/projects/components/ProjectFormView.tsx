'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { isAxiosError } from 'axios';
import { ArrowDownIcon, ArrowLeftIcon, ArrowUpIcon, LoaderCircleIcon, PlusIcon, Trash2Icon, XIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { PROJECT_PAINTS_PARAM, ROUTES } from '@/config/routes';
import { usePaintDetails } from '@/features/paints/api/usePaintDetail';
import { Swatch } from '@/features/paints/components/Swatch';
import { paintName } from '@/features/paints/lib/display';
import type { PaintDetail, PaintRowData } from '@/features/paints/types';
import { PaintPicker } from '@/features/recipes/components/PaintPicker';
import { Link, useRouter } from '@/i18n/navigation';
import { useProjectRecipeOptions, useSaveProject } from '../api/useProjects';
import {
  MAX_PROJECT_NAME_LENGTH,
  MAX_PROJECT_NOTES_LENGTH,
  MAX_PROJECT_STEPS,
  MAX_PROJECTS_PER_USER,
  MAX_STEP_NOTE_LENGTH,
  MAX_STEP_PAINTS,
  PROJECT_STAGES,
  type ProjectStage,
} from '../constants';
import {
  emptyProjectStep,
  paintsToInitialProjectForm,
  parsePrefillProjectPaintIds,
  type ProjectForm,
  projectSchema,
  STEP_SOURCES,
  type StepSource,
  toProjectRequest,
} from '../schemas/projectSchema';

const EMPTY: ProjectForm = { name: '', notes: '', steps: [] };

/** Skeleton matching the project form layout while prefilled paints load from the query string. */
function ProjectFormSkeleton({ stepCount }: { stepCount: number }) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5" data-testid="project-form-loading">
      <Skeleton className="h-5 w-32 rounded-md" />
      <Skeleton className="h-7 w-40 rounded-md" />
      <Skeleton className="h-14 w-full rounded-lg" />
      <Skeleton className="h-24 w-full rounded-lg" />
      <div className="flex flex-col gap-3">
        {Array.from({ length: stepCount }, (_, index) => (
          <Skeleton key={index} className="h-36 w-full rounded-lg" />
        ))}
      </div>
    </div>
  );
}

/** Create or edit a painting project; on /projects/new, pre-populates steps when ?paints= is in the URL. */
export function ProjectFormView({ projectId, initial = EMPTY }: { projectId?: number; initial?: ProjectForm }) {
  const locale = useLocale();
  const searchParams = useSearchParams();
  const rawPaintsParam = projectId === undefined ? searchParams?.get(PROJECT_PAINTS_PARAM) ?? null : null;
  const prefillIds = useMemo(() => parsePrefillProjectPaintIds(rawPaintsParam), [rawPaintsParam]);
  const prefillQueries = usePaintDetails(prefillIds);

  if (prefillIds.length > 0 && prefillQueries.some((query) => query.isPending)) {
    return <ProjectFormSkeleton stepCount={prefillIds.length} />;
  }

  const loadedPaints = prefillQueries
    .map((query) => query.data)
    .filter((paint): paint is PaintDetail => paint !== undefined);
  const resolvedInitial = prefillIds.length > 0 ? paintsToInitialProjectForm(loadedPaints, locale) : initial;

  return <ProjectFormBody key={prefillIds.join(',')} projectId={projectId} initial={resolvedInitial} />;
}

/** Inner form mounted once initial values are ready so React Hook Form starts populated cleanly. */
function ProjectFormBody({ projectId, initial }: { projectId?: number; initial: ProjectForm }) {
  const t = useTranslations('projects');
  const locale = useLocale();
  const router = useRouter();
  const save = useSaveProject(projectId);
  const recipes = useProjectRecipeOptions();
  const [limitReached, setLimitReached] = useState(false);
  // Keyed by useFieldArray's stable field.id so reordering or removing steps keeps UI state on the right step.
  const [pickerOpenByStep, setPickerOpenByStep] = useState<Record<string, boolean>>({});
  const [duplicateByStep, setDuplicateByStep] = useState<Record<string, boolean>>({});

  const form = useForm<ProjectForm>({
    resolver: zodResolver(projectSchema),
    defaultValues: initial,
  });
  const steps = useFieldArray({ control: form.control, name: 'steps' });
  const watchedSteps = useWatch({ control: form.control, name: 'steps' });
  const errors = form.formState.errors;

  const stageItems = useMemo(
    () => PROJECT_STAGES.map((stage) => ({ value: stage, label: t(`stages.${stage}`) })),
    [t],
  );

  const recipeItems = useMemo(
    () => [
      { value: null as number | null, label: t('chooseRecipe') },
      ...(recipes.data ?? []).map((recipe) => ({ value: recipe.id as number | null, label: recipe.name })),
    ],
    [recipes.data, t],
  );

  const message = (key?: string) => (key ? t(`errors.${key}` as 'errors.nameRequired') : undefined);

  const clearStepNotice = (stepId: string) => {
    setDuplicateByStep((previous) => (previous[stepId] ? { ...previous, [stepId]: false } : previous));
  };

  const switchSource = (index: number, stepId: string, nextSource: StepSource) => {
    form.setValue(`steps.${index}.source`, nextSource, { shouldDirty: true });
    clearStepNotice(stepId);
    if (nextSource !== 'paints') {
      form.setValue(`steps.${index}.paints`, [], { shouldDirty: true });
      form.clearErrors(`steps.${index}.paints`);
      setPickerOpenByStep((previous) => (previous[stepId] ? { ...previous, [stepId]: false } : previous));
    }
    if (nextSource !== 'recipe') {
      form.setValue(`steps.${index}.recipeId`, null, { shouldDirty: true });
      form.clearErrors(`steps.${index}.recipeId`);
    }
  };

  const addStepPaint = (stepIndex: number, stepId: string, paint: PaintRowData) => {
    const currentPaints = form.getValues(`steps.${stepIndex}.paints`) ?? [];
    if (currentPaints.length >= MAX_STEP_PAINTS) return;
    if (currentPaints.some((item) => item.paintId === paint.id)) {
      setDuplicateByStep((previous) => ({ ...previous, [stepId]: true }));
      return;
    }
    clearStepNotice(stepId);
    const next = [
      ...currentPaints,
      {
        paintId: paint.id,
        name: paintName(paint, locale),
        subtitle: [paint.brand, paint.brandCode].filter(Boolean).join(' · '),
        hexCode: paint.hexCode ?? null,
      },
    ];
    form.setValue(`steps.${stepIndex}.paints`, next, { shouldDirty: true, shouldValidate: true });
    setPickerOpenByStep((previous) => ({ ...previous, [stepId]: false }));
  };

  const removeStepPaint = (stepIndex: number, stepId: string, paintIndex: number) => {
    const currentPaints = form.getValues(`steps.${stepIndex}.paints`) ?? [];
    const next = currentPaints.filter((_, index) => index !== paintIndex);
    clearStepNotice(stepId);
    form.setValue(`steps.${stepIndex}.paints`, next, { shouldDirty: true, shouldValidate: true });
  };

  const moveStepPaint = (stepIndex: number, from: number, to: number) => {
    const currentPaints = [...(form.getValues(`steps.${stepIndex}.paints`) ?? [])];
    if (to < 0 || to >= currentPaints.length) return;
    const [moved] = currentPaints.splice(from, 1);
    currentPaints.splice(to, 0, moved);
    form.setValue(`steps.${stepIndex}.paints`, currentPaints, { shouldDirty: true });
  };

  const submit = form.handleSubmit(async (values) => {
    setLimitReached(false);
    try {
      const id = await save.mutateAsync(toProjectRequest(values));
      router.replace(ROUTES.project(id));
    } catch (failure) {
      if (isAxiosError(failure) && failure.response?.status === 409) {
        setLimitReached(true);
        return;
      }
      toast.error(t('saveError'));
    }
  });

  const backHref = projectId !== undefined ? ROUTES.project(projectId) : ROUTES.projects;

  return (
    <form onSubmit={submit} className="mx-auto flex max-w-2xl flex-col gap-5" data-testid="project-form" noValidate>
      <Link href={backHref} className="inline-flex items-center gap-1.5 self-start text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeftIcon className="size-4" aria-hidden />
        {projectId !== undefined ? t('backToProject') : t('backToProjects')}
      </Link>

      <h1 className="font-heading text-lg font-semibold">{projectId !== undefined ? t('editTitle') : t('newTitle')}</h1>

      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t('name')}
        <Input
          maxLength={MAX_PROJECT_NAME_LENGTH}
          aria-invalid={!!errors.name}
          data-testid="project-name"
          {...form.register('name')}
        />
        {errors.name && (
          <span className="text-sm font-normal text-destructive" role="alert">
            {message(errors.name.message)}
          </span>
        )}
      </label>

      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t('notes')}
        <textarea
          rows={3}
          maxLength={MAX_PROJECT_NOTES_LENGTH}
          className="w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm dark:bg-input/30"
          aria-invalid={!!errors.notes}
          data-testid="project-notes"
          {...form.register('notes')}
        />
        {errors.notes && (
          <span className="text-sm font-normal text-destructive" role="alert">
            {message(errors.notes.message)}
          </span>
        )}
      </label>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-sm font-medium">{t('steps')}</legend>

        {steps.fields.length === 0 && (
          <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground" data-testid="no-steps">
            {t('noStepsForm')}
          </p>
        )}

        <ol className="flex flex-col gap-3">
          {steps.fields.map((field, index) => {
            const current = watchedSteps?.[index] ?? field;
            const currentPaints = current.paints ?? [];
            const stepErrors = Array.isArray(errors.steps) ? errors.steps[index] : undefined;
            const paintError = stepErrors?.paints?.message ?? stepErrors?.paints?.root?.message;
            const stepNumber = index + 1;
            const canAddMore = currentPaints.length < MAX_STEP_PAINTS;
            const showPicker = canAddMore && (currentPaints.length === 0 || Boolean(pickerOpenByStep[field.id]));

            return (
              <li key={field.id} className="flex flex-col gap-3 rounded-lg border p-3" data-testid="project-step-row">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-muted-foreground tabular-nums">{stepNumber}.</span>
                    <Controller
                      control={form.control}
                      name={`steps.${index}.stage`}
                      render={({ field: stageField }) => (
                        <Select
                          items={stageItems}
                          value={stageField.value}
                          onValueChange={(next) => { if (next) stageField.onChange(next as ProjectStage); }}
                        >
                          <SelectTrigger
                            aria-label={t('stepStageOf', { number: stepNumber })}
                            className="h-8 min-w-32"
                            data-testid="step-stage"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {stageItems.map((item) => (
                              <SelectItem key={item.value} value={item.value}>
                                {item.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={index === 0}
                      aria-label={t('moveStepUp', { number: stepNumber })}
                      onClick={() => steps.move(index, index - 1)}
                      data-testid="move-step-up"
                    >
                      <ArrowUpIcon aria-hidden />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={index === steps.fields.length - 1}
                      aria-label={t('moveStepDown', { number: stepNumber })}
                      onClick={() => steps.move(index, index + 1)}
                      data-testid="move-step-down"
                    >
                      <ArrowDownIcon aria-hidden />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t('removeStep', { number: stepNumber })}
                      onClick={() => steps.remove(index)}
                      data-testid="remove-step"
                    >
                      <Trash2Icon aria-hidden />
                    </Button>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <ToggleGroup
                    aria-label={t('stepSourceOf', { number: stepNumber })}
                    variant="outline"
                    size="sm"
                    value={[current.source]}
                    onValueChange={(value) => {
                      const chosen = value[0] as StepSource | undefined;
                      if (chosen) switchSource(index, field.id, chosen);
                    }}
                  >
                    {STEP_SOURCES.map((source) => (
                      <ToggleGroupItem key={source} value={source} data-testid={`step-source-${source}`}>
                        {t(`sources.${source}`)}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>

                  {current.source === 'paints' && (
                    <div className="flex flex-col gap-2">
                      {currentPaints.length > 0 && (
                        <>
                          <ol className="flex flex-col gap-1.5" data-testid="step-paint-list">
                            {currentPaints.map((paint, paintIndex) => (
                              <li
                                key={paint.paintId}
                                className="flex items-center gap-2 rounded-lg border bg-muted/30 px-2.5 py-1.5"
                                data-testid="step-selected-paint"
                              >
                                <Swatch hex={paint.hexCode} />
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-sm font-medium">{paint.name}</span>
                                  {paint.subtitle && (
                                    <span className="block truncate text-xs text-muted-foreground">{paint.subtitle}</span>
                                  )}
                                </span>
                                {currentPaints.length > 1 && (
                                  <div className="flex shrink-0 items-center gap-0.5">
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon-sm"
                                      disabled={paintIndex === 0}
                                      aria-label={t('movePaintUp', { name: paint.name })}
                                      onClick={() => moveStepPaint(index, paintIndex, paintIndex - 1)}
                                      data-testid="move-step-paint-up"
                                    >
                                      <ArrowUpIcon aria-hidden />
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon-sm"
                                      disabled={paintIndex === currentPaints.length - 1}
                                      aria-label={t('movePaintDown', { name: paint.name })}
                                      onClick={() => moveStepPaint(index, paintIndex, paintIndex + 1)}
                                      data-testid="move-step-paint-down"
                                    >
                                      <ArrowDownIcon aria-hidden />
                                    </Button>
                                  </div>
                                )}
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={t('removeStepPaint', { name: paint.name })}
                                  onClick={() => removeStepPaint(index, field.id, paintIndex)}
                                  data-testid="remove-step-paint"
                                >
                                  <XIcon aria-hidden />
                                </Button>
                              </li>
                            ))}
                          </ol>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs text-muted-foreground tabular-nums" data-testid="step-paints-count">
                              {t('stepPaintsCount', { count: currentPaints.length, max: MAX_STEP_PAINTS })}
                            </span>
                            {canAddMore && !showPicker && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  clearStepNotice(field.id);
                                  setPickerOpenByStep((previous) => ({ ...previous, [field.id]: true }));
                                }}
                                data-testid="add-step-paint"
                              >
                                <PlusIcon data-icon="inline-start" aria-hidden />
                                {t('addAnotherPaint')}
                              </Button>
                            )}
                          </div>
                        </>
                      )}

                      {showPicker && (
                        <div className="flex flex-col gap-2">
                          <PaintPicker onPick={(paint) => addStepPaint(index, field.id, paint)} />
                          {currentPaints.length > 0 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="self-start"
                              onClick={() => {
                                clearStepNotice(field.id);
                                setPickerOpenByStep((previous) => ({ ...previous, [field.id]: false }));
                              }}
                              data-testid="cancel-step-paint-picker"
                            >
                              {t('cancel')}
                            </Button>
                          )}
                        </div>
                      )}

                      {duplicateByStep[field.id] && (
                        <span className="text-sm text-destructive" role="alert" data-testid="step-paint-duplicate">
                          {t('stepPaintDuplicate')}
                        </span>
                      )}

                      {paintError && (
                        <span className="text-sm text-destructive" role="alert" data-testid="step-paint-error">
                          {message(paintError)}
                        </span>
                      )}
                    </div>
                  )}

                  {current.source === 'recipe' && (
                    <div className="flex flex-col gap-1.5">
                      {recipes.isPending ? (
                        <span className="text-xs text-muted-foreground">{t('loadingRecipes')}</span>
                      ) : (recipes.data ?? []).length === 0 ? (
                        <span className="text-xs text-muted-foreground" data-testid="no-recipes-for-step">
                          {t('noRecipesForStep')}
                        </span>
                      ) : (
                        <Controller
                          control={form.control}
                          name={`steps.${index}.recipeId`}
                          render={({ field: recipeField }) => (
                            <Select
                              items={recipeItems}
                              value={recipeField.value}
                              onValueChange={(next) => recipeField.onChange(next ?? null)}
                            >
                              <SelectTrigger
                                aria-label={t('stepRecipeOf', { number: stepNumber })}
                                className="w-full"
                                data-testid="step-recipe-select"
                              >
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {recipeItems.map((item) => (
                                  <SelectItem key={String(item.value)} value={item.value}>
                                    {item.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      )}
                      {stepErrors?.recipeId && (
                        <span className="text-sm text-destructive" role="alert">
                          {message(stepErrors.recipeId.message)}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-1">
                  <Input
                    maxLength={MAX_STEP_NOTE_LENGTH}
                    placeholder={t('stepNotePlaceholder')}
                    aria-label={t('stepNoteOf', { number: stepNumber })}
                    aria-invalid={!!stepErrors?.note}
                    data-testid="step-note"
                    {...form.register(`steps.${index}.note`)}
                  />
                  {stepErrors?.note && (
                    <span className="text-sm text-destructive" role="alert">
                      {message(stepErrors.note.message)}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ol>

        <Button
          type="button"
          variant="outline"
          className="self-start"
          disabled={steps.fields.length >= MAX_PROJECT_STEPS}
          onClick={() => steps.append(emptyProjectStep(steps.fields.length === 0 ? 'Primer' : 'Basecoat'))}
          data-testid="add-step"
        >
          <PlusIcon data-icon="inline-start" />
          {t('addStep')}
        </Button>

        {errors.steps?.root?.message && (
          <p className="text-sm text-destructive" role="alert">
            {message(errors.steps.root.message)}
          </p>
        )}
      </fieldset>

      {limitReached && (
        <Alert variant="destructive" data-testid="project-limit-error">
          <AlertDescription>{t('limitReached', { max: MAX_PROJECTS_PER_USER })}</AlertDescription>
        </Alert>
      )}

      <Button type="submit" size="lg" disabled={save.isPending} data-testid="save-project">
        {save.isPending && <LoaderCircleIcon data-icon="inline-start" className="animate-spin" />}
        {t('save')}
      </Button>
    </form>
  );
}
