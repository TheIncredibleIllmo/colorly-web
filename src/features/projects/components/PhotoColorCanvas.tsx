'use client';

import { useTranslations } from 'next-intl';
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { hexOf } from '@/features/camera-match/lib/hexCode';
import { LoadError } from '@/features/paints/components/LoadError';
import { useProjectPhoto } from '../api/useProjectPhotos';
import { PHOTO_KEYBOARD_FAST_STEP, PHOTO_KEYBOARD_STEP } from '../constants';
import { useBlobUrl } from '../hooks/useBlobUrl';
import {
  clientToPhotoPoint,
  moveNormalizedPoint,
  type Point,
  sampleAverageColor,
} from '../lib/photoSampling';
import type { ProjectPhoto } from '../types';
import { type DragMagnifier, type OffscreenPhoto, PhotoOverlays } from './PhotoOverlays';

/**
 * Interactive photo stage: fits the full photo without cropping, samples a 7x7 average from one offscreen canvas on
 * press/drag or keyboard arrows, and delegates pins and magnifier rendering to PhotoOverlays.
 */
export function PhotoColorCanvas({
  projectId,
  photo,
  cursor,
  activeHex,
  selectedColorIndex,
  onSample,
  onSelectColor,
  onKeepCurrent,
}: {
  projectId: number;
  photo: ProjectPhoto;
  cursor: Point | null;
  activeHex: string | null;
  selectedColorIndex: number | null;
  onSample: (point: Point, hex: string) => void;
  onSelectColor: (index: number) => void;
  onKeepCurrent: () => void;
}) {
  const t = useTranslations('projects.photos');
  const query = useProjectPhoto(projectId, photo.id, 'lg');
  const blobUrl = useBlobUrl(query.data);

  const stageRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const draggingRef = useRef(false);

  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const [imageSize, setImageSize] = useState({ width: photo.width, height: photo.height });
  const [offscreen, setOffscreen] = useState<OffscreenPhoto | null>(null);
  const [magnifier, setMagnifier] = useState<DragMagnifier | null>(null);

  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    const measure = () => {
      const rect = node.getBoundingClientRect();
      setStageSize({ width: rect.width, height: rect.height });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [blobUrl]);

  const handleImageLoad = () => {
    const img = imgRef.current;
    if (!img) return;
    const width = img.naturalWidth || photo.width;
    const height = img.naturalHeight || photo.height;
    setImageSize({ width, height });

    if (width <= 0 || height <= 0) return;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        setOffscreen(null);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const imageData = ctx.getImageData(0, 0, width, height);
      setOffscreen({ canvas, pixels: imageData.data, width, height });
    } catch {
      setOffscreen(null);
    }
  };

  /** The color at a point, or null while the pixels are not ready: never a made-up color. */
  const readHexAt = (point: Point): string | null => {
    if (!offscreen) return null;
    return hexOf(sampleAverageColor(offscreen.pixels, offscreen.width, offscreen.height, point.x, point.y));
  };

  const sampleFromPointer = (event: PointerEvent<HTMLDivElement>, clamp: boolean) => {
    const stage = stageRef.current;
    if (!stage) return false;
    const rect = stage.getBoundingClientRect();
    const point = clientToPhotoPoint(event.clientX, event.clientY, rect, imageSize.width, imageSize.height, { clamp });
    if (!point) return false;

    const hex = readHexAt(point);
    if (!hex) return false;
    onSample(point, hex);
    setMagnifier({
      pointerX: event.clientX - rect.left,
      pointerY: event.clientY - rect.top,
      point,
      hex,
    });
    return true;
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    if (!sampleFromPointer(event, false)) return;
    draggingRef.current = true;
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    sampleFromPointer(event, true);
  };

  const handlePointerEnd = () => {
    draggingRef.current = false;
    setMagnifier(null);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? PHOTO_KEYBOARD_FAST_STEP : PHOTO_KEYBOARD_STEP;
    // Enter on a pin selects that pin.
    if (event.key === 'Enter' && event.target !== event.currentTarget) return;
    let dx = 0;
    let dy = 0;
    if (event.key === 'ArrowLeft') dx = -step;
    else if (event.key === 'ArrowRight') dx = step;
    else if (event.key === 'ArrowUp') dy = -step;
    else if (event.key === 'ArrowDown') dy = step;
    else if (event.key === 'Enter') {
      event.preventDefault();
      onKeepCurrent();
      return;
    } else {
      return;
    }

    event.preventDefault();
    const next = moveNormalizedPoint(cursor ?? { x: 0.5, y: 0.5 }, dx, dy);
    const hex = readHexAt(next);
    if (hex) onSample(next, hex);
  };

  // The address of a loaded photo is ready one render later: still loading, not an error.
  if (query.isPending || (query.data && !blobUrl)) {
    return (
      <div className="flex size-full items-center justify-center bg-muted/40 p-4" data-testid="photo-dialog-loading">
        <Skeleton className="size-full rounded-xl" />
      </div>
    );
  }

  if (query.isError || !blobUrl) {
    return (
      <div className="flex size-full items-center justify-center bg-muted/40 p-4" data-testid="photo-dialog-error">
        <LoadError onRetry={() => query.refetch()} />
      </div>
    );
  }

  return (
    <div
      ref={stageRef}
      tabIndex={0}
      role="application"
      aria-label={t('photoPickerLabel')}
      aria-roledescription={t('photoPickerRole')}
      className="relative flex size-full touch-none items-center justify-center overflow-hidden bg-muted/40 select-none outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onKeyDown={handleKeyDown}
      data-testid="photo-color-stage"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- authenticated WebP blob rendered via a component-owned object URL */}
      <img
        ref={imgRef}
        src={blobUrl}
        alt=""
        draggable={false}
        onLoad={handleImageLoad}
        className="pointer-events-none size-full object-contain"
        data-testid="photo-stage-image"
      />

      <PhotoOverlays
        photo={photo}
        stageSize={stageSize}
        imageSize={imageSize}
        cursor={cursor}
        activeHex={activeHex}
        selectedColorIndex={selectedColorIndex}
        magnifier={magnifier}
        offscreen={offscreen}
        onSelectColor={onSelectColor}
      />

      <span className="sr-only" aria-live="polite" data-testid="photo-live-hex">
        {activeHex ? t('liveHex', { hex: activeHex }) : ''}
      </span>
    </div>
  );
}
