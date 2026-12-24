'use client';

import { ImageOffIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';
import { useProjectPhoto } from '../api/useProjectPhotos';
import { PHOTO_THUMB_DOT_LIMIT } from '../constants';
import { useBlobUrl } from '../hooks/useBlobUrl';
import type { ProjectPhoto } from '../types';

/** Square 7rem thumbnail of a project photo with its saved-color dots and count badge. */
export function ProjectPhotoThumbnail({
  projectId,
  photo,
  index,
  onOpen,
  buttonRef,
}: {
  projectId: number;
  photo: ProjectPhoto;
  index: number;
  onOpen: () => void;
  buttonRef: (el: HTMLButtonElement | null) => void;
}) {
  const t = useTranslations('projects.photos');
  const query = useProjectPhoto(projectId, photo.id, 'sm');
  const url = useBlobUrl(query.data);

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={onOpen}
      aria-label={t('openPhoto', { number: index + 1, colors: photo.colors.length })}
      className="relative size-28 shrink-0 snap-start overflow-hidden rounded-xl border bg-muted outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      data-testid="project-photo-thumb"
      data-photo-id={photo.id}
    >
      {query.isPending || (query.data && !url) ? (
        <Skeleton className="size-full rounded-none" data-testid="photo-thumb-loading" />
      ) : query.isError || !url ? (
        <span
          className="flex size-full flex-col items-center justify-center gap-1 p-2 text-xs text-muted-foreground"
          data-testid="photo-thumb-error"
        >
          <ImageOffIcon className="size-5" aria-hidden />
          <span className="line-clamp-2 text-center">{t('thumbLoadError')}</span>
        </span>
      ) : (
        /* eslint-disable-next-line @next/next/no-img-element -- authenticated WebP blob rendered via a component-owned object URL */
        <img src={url} alt="" className="size-full object-cover" />
      )}

      {photo.colors.length > 0 && (
        <span
          className="absolute right-1.5 bottom-1.5 inline-flex items-center gap-1 rounded-full bg-background/90 px-1.5 py-0.5 text-xs font-medium text-foreground ring-1 ring-border backdrop-blur-xs"
          data-testid="photo-thumb-colors"
        >
          <span className="inline-flex -space-x-1" aria-hidden="true">
            {photo.colors.slice(0, PHOTO_THUMB_DOT_LIMIT).map((color, dotIndex) => (
              <span
                key={dotIndex}
                className="size-2.5 rounded-full ring-1 ring-background"
                style={{ backgroundColor: color.hexCode }}
              />
            ))}
          </span>
          <span className="tabular-nums">{photo.colors.length}</span>
        </span>
      )}
    </button>
  );
}
