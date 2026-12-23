'use client';

import { isAxiosError } from 'axios';
import { useLocale, useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';
import { LoadError } from '@/features/paints/components/LoadError';
import { useProject } from '../api/useProjects';
import { projectToForm } from '../schemas/projectSchema';
import { ProjectFormView } from './ProjectFormView';

/** Loads a project, then mounts the edit form with its initial values so React Hook Form starts populated. */
export function EditProjectView({ projectId }: { projectId: number }) {
  const t = useTranslations('projects');
  const locale = useLocale();
  const project = useProject(projectId);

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

  return <ProjectFormView projectId={projectId} initial={projectToForm(project.data, locale)} />;
}
