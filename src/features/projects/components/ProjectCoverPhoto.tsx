'use client';

import { ImageOffIcon } from 'lucide-react';
import { useRef } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { useProjectPhoto } from '../api/useProjectPhotos';
import { useBlobUrl } from '../hooks/useBlobUrl';
import { useNearViewport } from '../hooks/useNearViewport';

/**
 * Small cover photo shown on the left side of a project card (6rem wide, full card height, object-cover).
 * Waits until the card is near the viewport before fetching the authenticated WebP blob.
 */
export function ProjectCoverPhoto({ projectId, coverPhotoId }: { projectId: number; coverPhotoId: number }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const near = useNearViewport(containerRef);
  const query = useProjectPhoto(projectId, coverPhotoId, 'sm', { enabled: near, quiet: true });
  const url = useBlobUrl(query.data);

  return (
    <div
      ref={containerRef}
      className="w-24 shrink-0 self-stretch overflow-hidden bg-muted"
      data-testid="project-cover"
    >
      {!near || query.isPending || (query.data && !url) ? (
        <Skeleton className="size-full rounded-none" data-testid="project-cover-loading" />
      ) : query.isError || !url ? (
        <span
          className="flex size-full items-center justify-center text-muted-foreground"
          aria-hidden="true"
          data-testid="project-cover-fallback"
        >
          <ImageOffIcon className="size-5" />
        </span>
      ) : (
        /* eslint-disable-next-line @next/next/no-img-element -- authenticated WebP blob rendered via a component-owned object URL */
        <img src={url} alt="" className="size-full object-cover" data-testid="project-cover-image" />
      )}
    </div>
  );
}
