'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { paintName } from '@/features/paints/lib/display';
import { PHOTO_MAGNIFIER_SIZE_PX } from '../constants';
import {
  fitContainRect,
  isDarkHex,
  magnifierPosition,
  magnifierSourceRect,
  normalizedPhotoToContainer,
  type Point,
} from '../lib/photoSampling';
import type { ProjectPhoto } from '../types';

export type OffscreenPhoto = {
  canvas: HTMLCanvasElement;
  pixels: Uint8ClampedArray;
  width: number;
  height: number;
};

export type DragMagnifier = {
  pointerX: number;
  pointerY: number;
  point: Point;
  hex: string;
};

/**
 * Overlays rendered over the fitted photo: numbered kept-color pins (40 px touch target, 1.75 rem visible ring),
 * the active crosshair marker when resting on an unsaved spot, and the 6x round canvas magnifier while dragging.
 */
export function PhotoOverlays({
  photo,
  stageSize,
  imageSize,
  cursor,
  activeHex,
  selectedColorIndex,
  magnifier,
  offscreen,
  onSelectColor,
}: {
  photo: ProjectPhoto;
  stageSize: { width: number; height: number };
  imageSize: { width: number; height: number };
  cursor: Point | null;
  activeHex: string | null;
  selectedColorIndex: number | null;
  magnifier: DragMagnifier | null;
  offscreen: OffscreenPhoto | null;
  onSelectColor: (index: number) => void;
}) {
  const t = useTranslations('projects.photos');
  const tp = useTranslations('projects');
  const locale = useLocale();
  const magnifierCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = magnifierCanvasRef.current;
    if (!magnifier || !canvas || !offscreen) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const fitted = fitContainRect(stageSize.width, stageSize.height, imageSize.width, imageSize.height);
    const src = magnifierSourceRect(offscreen.width, offscreen.height, magnifier.point, fitted.width);
    ctx.clearRect(0, 0, PHOTO_MAGNIFIER_SIZE_PX, PHOTO_MAGNIFIER_SIZE_PX);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      offscreen.canvas,
      src.left,
      src.top,
      src.width,
      src.height,
      0,
      0,
      PHOTO_MAGNIFIER_SIZE_PX,
      PHOTO_MAGNIFIER_SIZE_PX,
    );
  }, [magnifier, offscreen, stageSize.width, stageSize.height, imageSize.width, imageSize.height]);

  const pinStyle = (point: Point) => {
    if (stageSize.width > 0 && stageSize.height > 0 && imageSize.width > 0 && imageSize.height > 0) {
      const pos = normalizedPhotoToContainer(point, stageSize.width, stageSize.height, imageSize.width, imageSize.height);
      return { left: `${pos.x}px`, top: `${pos.y}px` };
    }
    return { left: `${point.x * 100}%`, top: `${point.y * 100}%` };
  };

  const magnifierPos = magnifier
    ? magnifierPosition(magnifier.pointerX, magnifier.pointerY, stageSize.width, stageSize.height)
    : null;

  return (
    <>
      {photo.colors.map((color, index) => {
        const selected = selectedColorIndex === index;
        const paintLabel = color.paint
          ? color.paint.name
            ? paintName({ name: color.paint.name, nameEs: color.paint.nameEs ?? null }, locale)
            : tp('noLongerAvailable')
          : t('noPaintYet');
        return (
          <button
            key={`${index}-${color.x}-${color.y}`}
            type="button"
            style={pinStyle({ x: color.x, y: color.y })}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              onSelectColor(index);
            }}
            aria-pressed={selected}
            aria-label={t('pinLabel', { number: index + 1, hex: color.hexCode, paint: paintLabel })}
            className="absolute flex size-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring"
            data-testid="photo-pin"
            data-pin-index={index}
          >
            <span
              className={`flex size-7 items-center justify-center rounded-full text-xs font-semibold ring-2 ring-white shadow-[0_0_0_3px_rgba(0,0,0,0.7)] transition-transform motion-reduce:transition-none ${
                isDarkHex(color.hexCode) ? 'text-white' : 'text-black'
              } ${selected ? 'scale-115 motion-reduce:scale-100' : ''}`}
              style={{ backgroundColor: color.hexCode }}
            >
              {index + 1}
            </span>
          </button>
        );
      })}

      {cursor && selectedColorIndex === null && !magnifier && (
        <span
          aria-hidden="true"
          style={pinStyle(cursor)}
          className="pointer-events-none absolute flex size-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full ring-2 ring-white shadow-[0_0_0_3px_rgba(0,0,0,0.75)]"
          data-testid="photo-active-marker"
        >
          <span
            className="size-3 rounded-full"
            style={activeHex ? { backgroundColor: activeHex } : undefined}
          />
        </span>
      )}

      {magnifier && magnifierPos && (
        <div
          aria-hidden="true"
          style={{
            left: `${magnifierPos.left}px`,
            top: `${magnifierPos.top}px`,
            borderColor: magnifier.hex,
          }}
          className="pointer-events-none absolute z-20 size-28 overflow-hidden rounded-full border-[6px] bg-muted ring-2 ring-white shadow-md outline outline-1 outline-black/60"
          data-testid="photo-magnifier"
          data-placement={magnifierPos.placement}
        >
          <canvas
            ref={magnifierCanvasRef}
            width={PHOTO_MAGNIFIER_SIZE_PX}
            height={PHOTO_MAGNIFIER_SIZE_PX}
            className="size-full rounded-full"
          />
          <span className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-white shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
          <span className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-white shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
        </div>
      )}
    </>
  );
}
