'use client';

import { LoaderCircleIcon, Trash2Icon, XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';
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
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { marksOf, PaintDetailDialog } from '@/features/paints/components/PaintDetailDialog';
import type { PaintMatch } from '@/features/paints/types';
import { useDeleteProjectPhoto, useSavePhotoColors } from '../api/useProjectPhotos';
import { useAddProjectStep } from '../api/useProjects';
import { MAX_PHOTO_COLORS, type ProjectStage } from '../constants';
import { matchToPhotoPaint, type Point } from '../lib/photoSampling';
import type { Project, ProjectPhoto, ProjectPhotoColor } from '../types';
import { PhotoColorCanvas } from './PhotoColorCanvas';
import { PhotoColorsPanel } from './PhotoColorsPanel';

/**
 * Full-screen on phones and two-column on desktop: inspect one project photo, tap/drag to sample colors, pick the
 * closest paints, manage kept color pins, add a paint to the project's steps, or delete the photo.
 */
export function ProjectPhotoDialog({
  project,
  photo,
  photoIndex,
  onClose,
}: {
  project: Project;
  photo: ProjectPhoto | null;
  photoIndex: number;
  onClose: () => void;
}) {
  const t = useTranslations('projects.photos');
  const tp = useTranslations('projects');
  const saveColors = useSavePhotoColors(project.id);
  const deletePhoto = useDeleteProjectPhoto(project.id);
  const addStep = useAddProjectStep(project.id);

  const [lastPhotoId, setLastPhotoId] = useState<number | null>(photo?.id ?? null);
  const [cursor, setCursor] = useState<Point | null>(null);
  const [sampledHex, setSampledHex] = useState<string | null>(null);
  const [selectedColorIndex, setSelectedColorIndex] = useState<number | null>(null);
  const [openPaint, setOpenPaint] = useState<PaintMatch>();

  // Reset picker state when switching to a different photo without calling setState inside an effect.
  const currentPhotoId = photo?.id ?? null;
  if (currentPhotoId !== lastPhotoId) {
    setLastPhotoId(currentPhotoId);
    setCursor(null);
    setSampledHex(null);
    setSelectedColorIndex(null);
    setOpenPaint(undefined);
  }

  const effectiveSelectedIndex =
    photo && selectedColorIndex !== null && selectedColorIndex < photo.colors.length ? selectedColorIndex : null;
  const selectedColor = effectiveSelectedIndex !== null && photo ? photo.colors[effectiveSelectedIndex] : null;
  const activeHex = selectedColor ? selectedColor.hexCode : sampledHex;
  const activeCursor = selectedColor ? { x: selectedColor.x, y: selectedColor.y } : cursor;

  const handleSample = (point: Point, hex: string) => {
    setSelectedColorIndex(null);
    setCursor(point);
    setSampledHex(hex);
  };

  const handleSelectColor = (index: number) => {
    if (!photo || index < 0 || index >= photo.colors.length) return;
    const target = photo.colors[index];
    setSelectedColorIndex(index);
    setCursor({ x: target.x, y: target.y });
    setSampledHex(target.hexCode);
  };

  const handleKeepColor = () => {
    if (!photo || !activeCursor || !activeHex || effectiveSelectedIndex !== null) return;
    if (photo.colors.length >= MAX_PHOTO_COLORS) return;
    const nextColor: ProjectPhotoColor = {
      x: activeCursor.x,
      y: activeCursor.y,
      hexCode: activeHex,
      paint: null,
    };
    const nextColors = [...photo.colors, nextColor];
    setSelectedColorIndex(nextColors.length - 1);
    saveColors.save(photo.id, nextColors);
  };

  const handleUsePaint = (match: PaintMatch) => {
    if (!photo || !activeCursor || !activeHex) return;
    const paint = matchToPhotoPaint(match);
    if (effectiveSelectedIndex !== null) {
      const nextColors = photo.colors.map((color, index) =>
        index === effectiveSelectedIndex ? { ...color, paint } : color,
      );
      saveColors.save(photo.id, nextColors);
      return;
    }
    if (photo.colors.length >= MAX_PHOTO_COLORS) return;
    const nextColors: ProjectPhotoColor[] = [
      ...photo.colors,
      { x: activeCursor.x, y: activeCursor.y, hexCode: activeHex, paint },
    ];
    setSelectedColorIndex(nextColors.length - 1);
    saveColors.save(photo.id, nextColors);
  };

  const handleRemoveColor = (index: number) => {
    if (!photo) return;
    const nextColors = photo.colors.filter((_, i) => i !== index);
    if (effectiveSelectedIndex === index) {
      setSelectedColorIndex(null);
    } else if (effectiveSelectedIndex !== null && effectiveSelectedIndex > index) {
      setSelectedColorIndex(effectiveSelectedIndex - 1);
    }
    saveColors.save(photo.id, nextColors);
  };

  const handleAddToSteps = async (stage: ProjectStage, paintId: number) => {
    try {
      await addStep.mutateAsync({ stage, paintId });
      toast.success(t('addedToSteps'));
    } catch {
      toast.error(t('addToStepsError'));
    }
  };

  const handleDeletePhoto = async () => {
    if (!photo) return;
    try {
      await deletePhoto.mutateAsync(photo.id);
      onClose();
    } catch {
      toast.error(t('deletePhotoError'));
    }
  };

  return (
    <>
      <Dialog open={photo !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
        <DialogContent
          showCloseButton={false}
          className="inset-0 top-0 left-0 flex h-dvh max-h-dvh w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none p-0 sm:max-w-none lg:top-1/2 lg:left-1/2 lg:h-[min(88dvh,52rem)] lg:w-[min(94vw,70rem)] lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-xl"
          data-testid="project-photo-dialog"
        >
          {photo && (
            <>
              <header
                className="flex shrink-0 items-center justify-between gap-2 border-b pt-[calc(env(safe-area-inset-top)+0.5rem)] pr-[calc(env(safe-area-inset-right)+0.75rem)] pb-2 pl-[calc(env(safe-area-inset-left)+0.75rem)]"
                data-testid="project-photo-dialog-header"
              >
                <DialogTitle className="truncate font-heading text-base font-semibold">
                  {t('dialogTitle', { number: photoIndex + 1, total: project.photos.length })}
                </DialogTitle>
                <div className="flex shrink-0 items-center gap-1">
                  <AlertDialog>
                    <AlertDialogTrigger
                      render={
                        <Button
                          type="button"
                          variant="ghost"
                          className="min-h-10 min-w-10 text-destructive hover:bg-destructive/10 hover:text-destructive"
                          data-testid="delete-photo"
                        />
                      }
                    >
                      <Trash2Icon data-icon="inline-start" aria-hidden />
                      <span className="hidden sm:inline">{t('deletePhoto')}</span>
                      <span className="sr-only sm:hidden">{t('deletePhoto')}</span>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>{t('deletePhotoTitle')}</AlertDialogTitle>
                        <AlertDialogDescription>{t('deletePhotoBody')}</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel className="min-h-10">{tp('cancel')}</AlertDialogCancel>
                        <Button
                          type="button"
                          variant="destructive"
                          className="min-h-10"
                          disabled={deletePhoto.isPending}
                          onClick={handleDeletePhoto}
                          data-testid="confirm-delete-photo"
                        >
                          {deletePhoto.isPending && <LoaderCircleIcon data-icon="inline-start" className="animate-spin" />}
                          {t('deletePhoto')}
                        </Button>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-10"
                    aria-label={t('close')}
                    onClick={onClose}
                    data-testid="close-photo-dialog"
                  >
                    <XIcon aria-hidden />
                  </Button>
                </div>
              </header>

              <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
                <div
                  className="h-[46dvh] shrink-0 bg-muted/40 pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] lg:h-auto lg:min-w-0 lg:flex-1"
                  data-testid="project-photo-dialog-stage"
                >
                  <PhotoColorCanvas
                    key={photo.id}
                    projectId={project.id}
                    photo={photo}
                    cursor={activeCursor}
                    activeHex={activeHex}
                    selectedColorIndex={effectiveSelectedIndex}
                    onSample={handleSample}
                    onSelectColor={handleSelectColor}
                    onKeepCurrent={handleKeepColor}
                  />
                </div>
                <div
                  className="min-h-0 flex-1 overflow-y-auto border-t pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] lg:w-96 lg:flex-none lg:border-t-0 lg:border-l xl:w-[26rem]"
                  data-testid="project-photo-dialog-panel"
                >
                  <PhotoColorsPanel
                    project={project}
                    photo={photo}
                    activeHex={activeHex}
                    selectedColorIndex={effectiveSelectedIndex}
                    onKeepColor={handleKeepColor}
                    onUsePaint={handleUsePaint}
                    onSelectColor={handleSelectColor}
                    onRemoveColor={handleRemoveColor}
                    onAddToSteps={handleAddToSteps}
                    addingStep={addStep.isPending}
                    onOpenPaint={setOpenPaint}
                  />
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <PaintDetailDialog
        paintId={openPaint?.paintId}
        marks={marksOf(openPaint)}
        onClose={() => setOpenPaint(undefined)}
      />
    </>
  );
}
