import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useRef } from 'react';
import { toast } from 'sonner';
import { apiClient, type Schemas } from '@/lib/api-client';
import {
  PROJECT_PAGE_SIZE,
  PROJECT_RECIPE_PAGE_SIZE,
  PROJECTS_LIST_KEY,
  PROJECTS_QUERY_KEY,
  projectDetailKey,
  type ProjectStage,
} from '../constants';
import { projectToUpdateRequest } from '../schemas/projectSchema';
import type { PaginatedProjects, Project, ProjectRequest } from '../types';

export type RecipeOption = Pick<Schemas['RecipeSummaryDto'], 'id' | 'name'>;

/** GET /projects: the caller's own projects, newest first, 20 at a time. */
export function useProjects() {
  return useInfiniteQuery({
    queryKey: PROJECTS_LIST_KEY,
    queryFn: async ({ pageParam, signal }) =>
      (await apiClient.get<PaginatedProjects>('/projects', {
        params: { skip: pageParam, take: PROJECT_PAGE_SIZE },
        signal,
      })).data,
    initialPageParam: 0,
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((sum, page) => sum + page.items.length, 0);
      return loaded < last.total ? loaded : undefined;
    },
  });
}

/** GET /projects/{id}. Another user's project is a 404, same as one that does not exist. */
export function useProject(id: number) {
  return useQuery({
    queryKey: projectDetailKey(id),
    queryFn: async ({ signal }) => (await apiClient.get<Project>(`/projects/${id}`, { signal })).data,
    retry: false,
  });
}

/** POST /projects, or PUT /projects/{id} when an id is given. Returns the saved project's id. */
export function useSaveProject(id?: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (request: ProjectRequest) => {
      if (id === undefined) return (await apiClient.post<Project>('/projects', request)).data.id;
      const { data } = await apiClient.put<Project>(`/projects/${id}`, request);
      return data.id;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY }),
  });
}

/** DELETE /projects/{id}. */
export function useDeleteProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      await apiClient.delete(`/projects/${id}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY }),
  });
}

/** Loads all of the caller's recipes so a project step can link to any of them. */
export function useProjectRecipeOptions() {
  return useQuery({
    queryKey: ['recipes', 'options'] as const,
    queryFn: async ({ signal }): Promise<RecipeOption[]> => {
      const all: RecipeOption[] = [];
      let skip = 0;
      while (true) {
        const { data } = await apiClient.get<Schemas['PaginatedRecipes']>('/recipes', {
          params: { skip, take: PROJECT_RECIPE_PAGE_SIZE },
          signal,
        });
        for (const item of data.items) all.push({ id: item.id, name: item.name });
        if (data.items.length === 0 || all.length >= data.total) break;
        skip += data.items.length;
      }
      return all;
    },
  });
}

/**
 * Optimistically toggles one step's done flag and saves the project via PUT /projects/{id}.
 * Serializes saves in a promise queue so two quick ticks never overwrite or lose each other.
 */
export function useToggleProjectStep(projectId: number) {
  const queryClient = useQueryClient();
  const t = useTranslations('projects');
  const queueRef = useRef<Promise<void>>(Promise.resolve());
  const pendingRef = useRef(0);
  const stepSeqRef = useRef<Map<number, number>>(new Map());

  const toggle = useCallback((stepIndex: number, isDone: boolean) => {
    const key = projectDetailKey(projectId);
    const current = queryClient.getQueryData<Project>(key);
    if (!current || stepIndex < 0 || stepIndex >= current.steps.length) return;

    const seq = (stepSeqRef.current.get(stepIndex) ?? 0) + 1;
    stepSeqRef.current.set(stepIndex, seq);
    pendingRef.current += 1;

    void queryClient.cancelQueries({ queryKey: key });
    queryClient.setQueryData<Project>(key, (existing) => {
      if (!existing || stepIndex < 0 || stepIndex >= existing.steps.length) return existing;
      return {
        ...existing,
        steps: existing.steps.map((step, index) => (index === stepIndex ? { ...step, isDone } : step)),
      };
    });

    queueRef.current = queueRef.current
      .then(async () => {
        const latest = queryClient.getQueryData<Project>(key);
        if (!latest) return;
        const { data } = await apiClient.put<Project>(`/projects/${projectId}`, projectToUpdateRequest(latest));
        // Only adopt the server response when no newer tick is queued behind this one.
        if (pendingRef.current === 1) {
          queryClient.setQueryData<Project>(key, (existing) => (existing ? { ...data, photos: existing.photos } : data));
        }
      })
      .catch(() => {
        // Roll back only this step unless a newer toggle on the same step superseded it.
        if (stepSeqRef.current.get(stepIndex) === seq) {
          queryClient.setQueryData<Project>(key, (existing) => {
            if (!existing || stepIndex < 0 || stepIndex >= existing.steps.length) return existing;
            return {
              ...existing,
              steps: existing.steps.map((step, index) => (index === stepIndex ? { ...step, isDone: !isDone } : step)),
            };
          });
        }
        toast.error(t('toggleError'));
      })
      .finally(() => {
        pendingRef.current -= 1;
        if (pendingRef.current === 0) {
          void queryClient.invalidateQueries({ queryKey: PROJECTS_LIST_KEY });
        }
      });
  }, [projectId, queryClient, t]);

  return { toggle };
}

/** Appends one paint step at the end of a project via PUT /projects/{id} and writes the returned project into cache. */
export function useAddProjectStep(projectId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ stage, paintId }: { stage: ProjectStage; paintId: number }) => {
      const current = queryClient.getQueryData<Project>(projectDetailKey(projectId));
      if (!current) throw new Error('Project not loaded');
      const base = projectToUpdateRequest(current);
      const request: ProjectRequest = {
        ...base,
        steps: [
          ...base.steps,
          { stage, paintIds: [paintId], recipeId: null, note: null, isDone: false },
        ],
      };
      return (await apiClient.put<Project>(`/projects/${projectId}`, request)).data;
    },
    onSuccess: (updated) => {
      // Photo colors are saved on their own: keep the ones on screen.
      queryClient.setQueryData<Project>(projectDetailKey(projectId), (existing) =>
        existing ? { ...updated, photos: existing.photos } : updated,
      );
      void queryClient.invalidateQueries({ queryKey: PROJECTS_LIST_KEY });
    },
  });
}
