'use client';

import { isAxiosError } from 'axios';
import { ArrowLeftIcon, BookOpenIcon, LoaderCircleIcon, PencilIcon, Trash2Icon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';
import { PaintMarks } from '@/components/paint-marks';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/config/routes';
import { LoadError } from '@/features/paints/components/LoadError';
import { PaintDetailDialog } from '@/features/paints/components/PaintDetailDialog';
import { Swatch } from '@/features/paints/components/Swatch';
import { paintName } from '@/features/paints/lib/display';
import { Link, useRouter } from '@/i18n/navigation';
import { useDeleteProject, useProject, useToggleProjectStep } from '../api/useProjects';
import { PROJECT_STAGES, type ProjectStage } from '../constants';
import { projectProgress } from '../schemas/projectSchema';
import { ProjectPhotosSection } from './ProjectPhotosSection';

function isKnownStage(stage: string): stage is ProjectStage {
  return (PROJECT_STAGES as readonly string[]).includes(stage);
}

/** One painting project: steps in order with optimistic completion checkboxes, paint dialog, recipe links, Edit and Delete. */
export function ProjectDetailView({ projectId }: { projectId: number }) {
  const t = useTranslations('projects');
  const locale = useLocale();
  const router = useRouter();
  const project = useProject(projectId);
  const remove = useDeleteProject();
  const toggleStep = useToggleProjectStep(projectId);
  const [openPaintId, setOpenPaintId] = useState<number>();

  if (project.isPending) return <Skeleton className="h-48" />;
  if (project.isError) {
    if (isAxiosError(project.error) && project.error.response?.status === 404) {
      return <p className="py-10 text-center text-muted-foreground" data-testid="project-not-found">{t('notFound')}</p>;
    }
    return <LoadError onRetry={() => project.refetch()} />;
  }
  if (!project.data) {
    return <p className="py-10 text-center text-muted-foreground" data-testid="project-not-found">{t('notFound')}</p>;
  }

  const { data } = project;
  const doneCount = data.steps.filter((step) => step.isDone).length;
  const percent = projectProgress(data.steps.length, doneCount);

  const confirmDelete = async () => {
    try {
      await remove.mutateAsync(projectId);
      router.push(ROUTES.projects);
    } catch {
      toast.error(t('deleteError'));
    }
  };

  return (
    <section className="mx-auto flex max-w-2xl flex-col gap-5" data-testid="project-detail">
      <Link
        href={ROUTES.projects}
        className="inline-flex items-center gap-1.5 self-start text-sm text-muted-foreground hover:text-foreground"
        data-testid="back-to-projects"
      >
        <ArrowLeftIcon className="size-4" aria-hidden />
        {t('backToProjects')}
      </Link>

      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-lg font-semibold" data-testid="project-title">{data.name}</h1>
        {data.notes && <p className="whitespace-pre-line text-sm text-muted-foreground" data-testid="project-notes">{data.notes}</p>}
      </div>

      <ProjectPhotosSection project={data} />

      <div className="flex flex-col gap-1.5" data-testid="project-detail-progress">
        <span className="text-sm text-muted-foreground tabular-nums">
          {t('stepsDone', { done: doneCount, total: data.steps.length })}
        </span>
        <Progress value={percent} aria-label={t('stepsDone', { done: doneCount, total: data.steps.length })} />
      </div>

      {data.steps.length === 0 ? (
        <p className="text-sm text-muted-foreground" data-testid="project-no-steps">{t('noStepsDetail')}</p>
      ) : (
        <ol className="flex flex-col gap-2">
          {data.steps.map((step, index) => {
            const stageLabel = isKnownStage(step.stage) ? t(`stages.${step.stage}`) : step.stage;
            const paints = step.paints ?? [];
            const hasRecipe = step.recipeId != null && step.recipeName != null;
            const isRecipeGone = step.recipeId != null && !step.recipeName;

            return (
              <li
                key={index}
                className="flex items-start gap-3 rounded-lg border p-3"
                data-testid="project-step"
                data-done={step.isDone ? 'true' : 'false'}
              >
                <Checkbox
                  className="mt-0.5"
                  checked={step.isDone}
                  onCheckedChange={(checked) => toggleStep.toggle(index, checked)}
                  aria-label={t('toggleStep', { number: index + 1, stage: stageLabel })}
                  data-testid="step-checkbox"
                />
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="info" data-testid="step-stage-badge">{stageLabel}</Badge>
                  </div>

                  {paints.length > 0 && (
                    <ul className="flex flex-col gap-1.5" data-testid="step-paints">
                      {paints.map((paint, paintIndex) => {
                        if (paint.name == null) {
                          return (
                            <li key={`${paint.paintId}-${paintIndex}`}>
                              <span className="text-sm italic text-muted-foreground" data-testid="step-unavailable">
                                {t('noLongerAvailable')}
                              </span>
                            </li>
                          );
                        }
                        const paintSubtitle = [paint.brand, paint.brandCode].filter(Boolean).join(' · ');
                        return (
                          <li key={paint.paintId} className="flex flex-wrap items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => setOpenPaintId(paint.paintId)}
                              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md text-left outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                              data-testid="step-paint-button"
                            >
                              <Swatch hex={paint.hexCode ?? null} />
                              <span className="min-w-0">
                                <span className={`line-clamp-2 break-words text-sm font-medium ${step.isDone ? 'text-muted-foreground line-through' : ''}`}>
                                  {paintName({ name: paint.name, nameEs: paint.nameEs ?? null }, locale)}
                                </span>
                                {paintSubtitle && (
                                  <span className="line-clamp-2 break-words text-xs text-muted-foreground">{paintSubtitle}</span>
                                )}
                              </span>
                            </button>
                            {paint.inExistences ? (
                              <PaintMarks inExistences />
                            ) : (
                              <Badge variant="secondary" data-testid="step-paint-missing">{t('dontHaveIt')}</Badge>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  {hasRecipe && step.recipeId != null && step.recipeName != null && (
                    <Link
                      href={ROUTES.recipe(step.recipeId)}
                      className={`inline-flex items-center gap-1.5 self-start text-sm font-medium hover:underline ${step.isDone ? 'text-muted-foreground line-through' : ''}`}
                      data-testid="step-recipe-link"
                    >
                      <BookOpenIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                      <span className="truncate">{step.recipeName}</span>
                    </Link>
                  )}

                  {isRecipeGone && (
                    <span className="text-sm italic text-muted-foreground" data-testid="step-unavailable">
                      {t('noLongerAvailable')}
                    </span>
                  )}

                  {step.note && (
                    <p className={`text-sm ${step.isDone ? 'text-muted-foreground line-through' : 'text-muted-foreground'}`} data-testid="step-note-text">
                      {step.note}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <div className="flex flex-wrap gap-2">
        <Button nativeButton={false} render={<Link href={ROUTES.projectEdit(projectId)} />} data-testid="edit-project">
          <PencilIcon data-icon="inline-start" />
          {t('edit')}
        </Button>
        <AlertDialog>
          <AlertDialogTrigger render={<Button variant="outline" data-testid="delete-project" />}>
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

      <PaintDetailDialog paintId={openPaintId} onClose={() => setOpenPaintId(undefined)} />
    </section>
  );
}
