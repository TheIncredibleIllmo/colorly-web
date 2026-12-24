import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useRef } from 'react';
import { toast } from 'sonner';
import { QUIET_READ } from '@/components/query-error-toast';
import { apiClient } from '@/lib/api-client';
import {
  PROJECTS_LIST_KEY,
  projectDetailKey,
  projectPhotoKey,
} from '../constants';
import { photoColorsToInputs } from '../lib/photoSampling';
import type { Project, ProjectPhotoColor, ProjectPhotoSize } from '../types';

/**
 * GET /projects/{id}/photos/{photoId}/{size}: fetches the authenticated WebP blob.
 * Returns the Blob itself — each component creates and revokes its own object URL via `useBlobUrl`.
 */
export function useProjectPhoto(
  projectId: number,
  photoId: number | null | undefined,
  size: ProjectPhotoSize,
  { enabled = true, quiet = false }: { enabled?: boolean; quiet?: boolean } = {},
) {
  return useQuery({
    queryKey: projectPhotoKey(projectId, photoId ?? 0, size),
    queryFn: async ({ signal }) =>
      (await apiClient.get<Blob>(`/projects/${projectId}/photos/${photoId}/${size}`, {
        responseType: 'blob',
        signal,
      })).data,
    enabled: Boolean(photoId) && enabled,
    staleTime: Infinity,
    meta: quiet ? QUIET_READ : undefined,
  });
}

/** The project on screen with the photos the server returned: a step saved meanwhile is not lost. */
function withPhotosOf(existing: Project | undefined, updated: Project): Project {
  return existing ? { ...existing, photos: updated.photos, updatedAt: updated.updatedAt } : updated;
}

/** POST /projects/{id}/photos (multipart `file`). Writes the returned project straight into cache. */
export function useAddProjectPhoto(projectId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append('file', file);
      return (await apiClient.post<Project>(`/projects/${projectId}/photos`, form)).data;
    },
    onSuccess: (updated) => {
      const key = projectDetailKey(projectId);
      const previous = queryClient.getQueryData<Project>(key);
      const coverChanged =
        !previous || previous.photos.length === 0 || previous.photos[0]?.id !== updated.photos[0]?.id;
      queryClient.setQueryData<Project>(key, (existing) => withPhotosOf(existing, updated));
      if (coverChanged) {
        void queryClient.invalidateQueries({ queryKey: PROJECTS_LIST_KEY });
      }
    },
  });
}

/** DELETE /projects/{id}/photos/{photoId}. Updates project cache and refreshes list when cover may have changed. */
export function useDeleteProjectPhoto(projectId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (photoId: number) => {
      await apiClient.delete(`/projects/${projectId}/photos/${photoId}`);
    },
    onSuccess: (_data, photoId) => {
      const key = projectDetailKey(projectId);
      const previous = queryClient.getQueryData<Project>(key);
      const coverChanged = !previous || previous.photos[0]?.id === photoId;
      queryClient.setQueryData<Project>(key, (existing) =>
        existing ? { ...existing, photos: existing.photos.filter((photo) => photo.id !== photoId) } : existing,
      );
      queryClient.removeQueries({ queryKey: projectPhotoKey(projectId, photoId, 'sm') });
      queryClient.removeQueries({ queryKey: projectPhotoKey(projectId, photoId, 'lg') });
      if (coverChanged) {
        void queryClient.invalidateQueries({ queryKey: PROJECTS_LIST_KEY });
      }
    },
  });
}

/**
 * Optimistically saves a photo's colors via PUT /projects/{id}/photos/{photoId}/colors.
 * Serializes saves in a promise queue so two quick changes never overwrite each other, and rolls back on error.
 */
export function useSavePhotoColors(projectId: number) {
  const queryClient = useQueryClient();
  const t = useTranslations('projects.photos');
  const queueRef = useRef<Promise<void>>(Promise.resolve());
  const pendingRef = useRef(0);
  const photoSeqRef = useRef<Map<number, number>>(new Map());
  const confirmedColorsRef = useRef<Map<number, ProjectPhotoColor[]>>(new Map());

  const save = useCallback(
    (photoId: number, nextColors: ProjectPhotoColor[]) => {
      const key = projectDetailKey(projectId);
      const current = queryClient.getQueryData<Project>(key);
      const currentPhoto = current?.photos.find((photo) => photo.id === photoId);
      if (!current || !currentPhoto) return;

      if (!confirmedColorsRef.current.has(photoId)) {
        confirmedColorsRef.current.set(photoId, currentPhoto.colors);
      }

      const seq = (photoSeqRef.current.get(photoId) ?? 0) + 1;
      photoSeqRef.current.set(photoId, seq);
      pendingRef.current += 1;

      void queryClient.cancelQueries({ queryKey: key });
      queryClient.setQueryData<Project>(key, (existing) => {
        if (!existing) return existing;
        return {
          ...existing,
          photos: existing.photos.map((photo) =>
            photo.id === photoId ? { ...photo, colors: nextColors } : photo,
          ),
        };
      });

      queueRef.current = queueRef.current
        .then(async () => {
          const latest = queryClient.getQueryData<Project>(key);
          const latestPhoto = latest?.photos.find((photo) => photo.id === photoId);
          const colorsToSend = latestPhoto ? latestPhoto.colors : nextColors;
          const { data } = await apiClient.put<Project>(
            `/projects/${projectId}/photos/${photoId}/colors`,
            { colors: photoColorsToInputs(colorsToSend) },
          );
          const serverPhoto = data.photos.find((photo) => photo.id === photoId);
          if (serverPhoto) {
            confirmedColorsRef.current.set(photoId, serverPhoto.colors);
          }
          // Only adopt the server response when no newer change is queued behind this one.
          if (pendingRef.current === 1) {
            queryClient.setQueryData<Project>(key, (existing) => withPhotosOf(existing, data));
          }
        })
        .catch(() => {
          if (photoSeqRef.current.get(photoId) === seq) {
            const fallback = confirmedColorsRef.current.get(photoId) ?? [];
            queryClient.setQueryData<Project>(key, (existing) => {
              if (!existing) return existing;
              return {
                ...existing,
                photos: existing.photos.map((photo) =>
                  photo.id === photoId ? { ...photo, colors: fallback } : photo,
                ),
              };
            });
          }
          toast.error(t('saveColorsError'));
        })
        .finally(() => {
          pendingRef.current -= 1;
          if (pendingRef.current === 0) {
            confirmedColorsRef.current.clear();
          }
        });
    },
    [projectId, queryClient, t],
  );

  return { save };
}
