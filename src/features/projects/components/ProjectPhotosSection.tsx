'use client';

import { CameraIcon, CircleAlertIcon, LoaderCircleIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { PROJECT_PHOTO_PARAM, projectWithPhotoRoute, ROUTES } from '@/config/routes';
import { useRouter } from '@/i18n/navigation';
import { preparePhoto } from '@/lib/prepare-image';
import { useAddProjectPhoto } from '../api/useProjectPhotos';
import {
  MAX_PROJECT_PHOTO_BYTES,
  MAX_PROJECT_PHOTOS,
  PROJECT_PHOTO_TYPES,
} from '../constants';
import { isAcceptedPhotoType, photoUploadErrorKey } from '../lib/photoSampling';
import type { Project } from '../types';
import { ProjectPhotoDialog } from './ProjectPhotoDialog';
import { ProjectPhotoThumbnail } from './ProjectPhotoThumbnail';

/**
 * Photos section on a project detail page: horizontal snap strip on phones, wrapping grid on desktop, upload tile
 * (camera icon + hidden file input), local upload preview, and the full photo color-picker dialog synced to `?photo=id`.
 */
export function ProjectPhotosSection({ project }: { project: Project }) {
  const t = useTranslations('projects.photos');
  const router = useRouter();
  const searchParams = useSearchParams();
  const addPhoto = useAddProjectPhoto(project.id);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const thumbRefs = useRef<Map<number, HTMLButtonElement | null>>(new Map());
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const prevOpenPhotoIdRef = useRef<number | null>(null);
  const openedHereRef = useRef(false);

  const [uploadingPreview, setUploadingPreview] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const rawPhotoParam = searchParams.get(PROJECT_PHOTO_PARAM);
  const requestedPhotoId = rawPhotoParam ? Number(rawPhotoParam) : null;
  const openPhotoIndex =
    requestedPhotoId !== null && Number.isInteger(requestedPhotoId)
      ? project.photos.findIndex((photo) => photo.id === requestedPhotoId)
      : -1;
  const openPhoto = openPhotoIndex >= 0 ? project.photos[openPhotoIndex] : null;
  const openPhotoId = openPhoto?.id ?? null;

  // Return focus to the thumbnail that opened the dialog whenever it closes (including via browser Back).
  useEffect(() => {
    const previous = prevOpenPhotoIdRef.current;
    prevOpenPhotoIdRef.current = openPhotoId;
    if (previous !== null && openPhotoId === null) {
      const target = thumbRefs.current.get(previous) ?? addButtonRef.current;
      target?.focus();
    }
  }, [openPhotoId]);

  useEffect(() => {
    return () => {
      if (uploadingPreview) URL.revokeObjectURL(uploadingPreview);
    };
  }, [uploadingPreview]);

  const openPicker = () => fileInputRef.current?.click();

  const handleFile = async (original: File) => {
    setUploadError(null);
    if (!isAcceptedPhotoType(original.type)) {
      setUploadError(t('errors.notAPhoto'));
      return;
    }

    let prepared: File;
    try {
      prepared = await preparePhoto(original);
    } catch {
      setUploadError(t('errors.notAPhoto'));
      return;
    }

    if (prepared.size > MAX_PROJECT_PHOTO_BYTES) {
      setUploadError(t('errors.tooBig'));
      return;
    }

    const previewUrl = URL.createObjectURL(prepared);
    setUploadingPreview(previewUrl);
    addPhoto.mutate(prepared, {
      onSuccess: () => {
        setUploadingPreview((current) => {
          if (current) URL.revokeObjectURL(current);
          return null;
        });
      },
      onError: (error) => {
        setUploadingPreview((current) => {
          if (current) URL.revokeObjectURL(current);
          return null;
        });
        const key = photoUploadErrorKey(error, typeof navigator === 'undefined' ? true : navigator.onLine);
        setUploadError(
          key === 'tooManyPhotos'
            ? t('errors.tooManyPhotos', { max: MAX_PROJECT_PHOTOS })
            : t(`errors.${key}`),
        );
      },
    });
  };

  const handleOpenPhoto = (photoId: number) => {
    openedHereRef.current = true;
    router.push(projectWithPhotoRoute(project.id, photoId), { scroll: false });
  };

  const handleClosePhoto = () => {
    // Opened from a thumbnail: go back, so the project is not in the history twice.
    if (openedHereRef.current) {
      openedHereRef.current = false;
      router.back();
    } else {
      router.replace(ROUTES.project(project.id), { scroll: false });
    }
  };

  const isAtMax = project.photos.length >= MAX_PROJECT_PHOTOS;
  const showAddTile = !isAtMax && !uploadingPreview;

  return (
    <section className="flex flex-col gap-2.5" aria-label={t('title')} data-testid="project-photos-section">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-sm font-medium">{t('title')}</h2>
        {project.photos.length > 0 && (
          <span className="text-xs text-muted-foreground tabular-nums">
            {t('count', { count: project.photos.length, max: MAX_PROJECT_PHOTOS })}
          </span>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept={PROJECT_PHOTO_TYPES.join(',')}
        className="hidden"
        tabIndex={-1}
        aria-hidden
        data-testid="project-photo-file"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void handleFile(file);
          event.target.value = ''; // allow choosing the same file again after an error
        }}
      />

      {project.photos.length === 0 && !uploadingPreview ? (
        <div
          className="flex flex-col items-start gap-3 rounded-xl border border-dashed p-4 sm:flex-row sm:items-center sm:justify-between"
          data-testid="project-photos-empty"
        >
          <p className="text-sm text-muted-foreground">{t('emptyHint')}</p>
          <Button
            ref={addButtonRef}
            type="button"
            variant="outline"
            className="min-h-10 shrink-0"
            onClick={openPicker}
            data-testid="add-project-photo"
          >
            <CameraIcon data-icon="inline-start" aria-hidden />
            {t('addPhoto')}
          </Button>
        </div>
      ) : (
        <div
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
          data-testid="project-photos-list"
        >
          {project.photos.map((photo, index) => (
            <ProjectPhotoThumbnail
              key={photo.id}
              projectId={project.id}
              photo={photo}
              index={index}
              onOpen={() => handleOpenPhoto(photo.id)}
              buttonRef={(el) => {
                if (el) thumbRefs.current.set(photo.id, el);
                else thumbRefs.current.delete(photo.id);
              }}
            />
          ))}

          {uploadingPreview && (
            <div
              className="relative size-28 shrink-0 snap-start overflow-hidden rounded-xl border bg-muted"
              aria-label={t('uploading')}
              data-testid="photo-uploading-tile"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- local preview of the photo currently uploading */}
              <img src={uploadingPreview} alt="" className="size-full object-cover opacity-50" />
              <span className="absolute inset-0 flex items-center justify-center">
                <LoaderCircleIcon className="size-6 animate-spin text-foreground" aria-hidden />
              </span>
            </div>
          )}

          {showAddTile && (
            <button
              ref={addButtonRef}
              type="button"
              onClick={openPicker}
              className="flex size-28 shrink-0 snap-start flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed px-2 text-center text-xs font-medium text-muted-foreground transition-colors outline-none hover:bg-muted/50 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
              data-testid="add-project-photo"
            >
              <CameraIcon className="size-5" aria-hidden />
              <span>{t('addPhoto')}</span>
            </button>
          )}
        </div>
      )}

      {isAtMax && (
        <p className="text-xs text-muted-foreground" data-testid="project-photos-max">
          {t('maxReached', { max: MAX_PROJECT_PHOTOS })}
        </p>
      )}

      {uploadError && (
        <Alert variant="destructive" data-testid="project-photo-error">
          <CircleAlertIcon />
          <AlertTitle>{uploadError}</AlertTitle>
        </Alert>
      )}

      <ProjectPhotoDialog
        project={project}
        photo={openPhoto}
        photoIndex={openPhotoIndex}
        onClose={handleClosePhoto}
      />
    </section>
  );
}
