'use client';

import { LoaderCircleIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { useFormatter, useNow, useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';
import { RecipesSwitch } from '@/components/recipes-switch';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/config/routes';
import { LoadError } from '@/features/paints/components/LoadError';
import { Swatch } from '@/features/paints/components/Swatch';
import { Link } from '@/i18n/navigation';
import { useDeleteProject, useProjects } from '../api/useProjects';
import { PROJECT_CARD_SWATCH_LIMIT, PROJECT_SKELETON_COUNT } from '../constants';
import { projectProgress } from '../schemas/projectSchema';

/** My Projects: the signed-in person's painting projects, newest first. */
export function ProjectsView() {
  const t = useTranslations('projects');
  const format = useFormatter();
  const now = useNow();
  const projects = useProjects();
  const items = projects.data?.pages.flatMap((page) => page.items) ?? [];
  const remove = useDeleteProject();
  const [deleting, setDeleting] = useState<{ id: number; name: string } | null>(null);

  const confirmDelete = () => {
    const target = deleting;
    setDeleting(null);
    if (target) {
      remove.mutate(target.id, {
        onSuccess: () => toast.success(t('deleted')),
        onError: () => toast.error(t('deleteError')),
      });
    }
  };

  return (
    <section className="flex flex-col gap-4" data-testid="projects-view">
      <RecipesSwitch active="projects" />

      <div className="flex items-center justify-between">
        <h1 className="font-heading text-lg font-semibold">{t('title')}</h1>
        <Button nativeButton={false} render={<Link href={ROUTES.projectNew} />} data-testid="new-project">
          <PlusIcon data-icon="inline-start" />
          {t('new')}
        </Button>
      </div>

      {projects.isError && <LoadError onRetry={() => projects.refetch()} />}

      {projects.isPending ? (
        <div className="flex flex-col gap-2" data-testid="projects-loading">
          {Array.from({ length: PROJECT_SKELETON_COUNT }, (_, index) => (
            <Skeleton key={index} className="h-28" />
          ))}
        </div>
      ) : items.length === 0 && !projects.isError ? (
        <div className="flex flex-col items-center gap-3 py-10 text-center" data-testid="projects-empty">
          <p className="text-muted-foreground">{t('empty')}</p>
          <Button nativeButton={false} render={<Link href={ROUTES.projectNew} />} data-testid="create-first-project">
            {t('createFirst')}
          </Button>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((project) => {
            const visibleSwatches = project.swatches.slice(0, PROJECT_CARD_SWATCH_LIMIT);
            const overflow = Math.max(0, project.swatches.length - PROJECT_CARD_SWATCH_LIMIT);
            const percent = projectProgress(project.stepCount, project.doneCount);
            return (
              <li key={project.id}>
                <Card className="flex-row items-stretch gap-0 py-0 transition-colors hover:bg-muted/50">
                  <Link href={ROUTES.project(project.id)} data-testid="project-card" className="flex min-w-0 flex-1 flex-col">
                    <CardContent className="flex flex-col gap-2 py-4">
                      <span className="truncate font-medium">{project.name}</span>
                      {visibleSwatches.length > 0 && (
                        <span className="flex flex-wrap items-center gap-1" data-testid="project-swatches">
                          {visibleSwatches.map((hex, index) => (
                            <Swatch key={`${hex}-${index}`} hex={hex} size="1rem" />
                          ))}
                          {overflow > 0 && (
                            <span
                              className="ml-0.5 text-xs font-medium text-muted-foreground tabular-nums"
                              data-testid="project-swatches-overflow"
                            >
                              +{overflow}
                            </span>
                          )}
                        </span>
                      )}
                      <div className="flex flex-col gap-1">
                        <span className="text-sm text-muted-foreground tabular-nums" data-testid="project-steps-summary">
                          {t('stepsDone', { done: project.doneCount, total: project.stepCount })}
                        </span>
                        <Progress value={percent} aria-label={t('stepsDone', { done: project.doneCount, total: project.stepCount })} data-testid="project-progress" />
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {t('edited', { when: format.relativeTime(new Date(project.updatedAt ?? project.createdAt), now) })}
                      </span>
                    </CardContent>
                  </Link>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-auto shrink-0 self-stretch rounded-none text-destructive hover:bg-destructive/10 hover:text-destructive"
                    aria-label={t('deleteProject', { name: project.name })}
                    onClick={() => setDeleting({ id: project.id, name: project.name })}
                    data-testid="delete-project-card"
                  >
                    <Trash2Icon aria-hidden />
                  </Button>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <AlertDialog open={deleting !== null} onOpenChange={(open) => { if (!open) setDeleting(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('deleteTitle', { name: deleting?.name ?? '' })}</AlertDialogTitle>
            <AlertDialogDescription>{t('deleteBody')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
            <Button variant="destructive" onClick={confirmDelete} data-testid="confirm-delete-card">
              {t('delete')}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {projects.hasNextPage && (
        <Button
          className="self-center"
          variant="outline"
          size="lg"
          disabled={projects.isFetchingNextPage}
          onClick={() => projects.fetchNextPage()}
          data-testid="projects-load-more"
        >
          {projects.isFetchingNextPage && <LoaderCircleIcon data-icon="inline-start" className="animate-spin" />}
          {t('loadMore')}
        </Button>
      )}
    </section>
  );
}
