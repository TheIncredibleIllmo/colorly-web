import { isAxiosError } from 'axios';
import type { Rgb } from '@/features/camera-match/lib/extractColor';
import { parseHex } from '@/features/camera-match/lib/hexCode';
import type { PaintMatch } from '@/features/paints/types';
import {
  PHOTO_MAGNIFIER_EDGE_MARGIN_PX,
  PHOTO_MAGNIFIER_OFFSET_PX,
  PHOTO_MAGNIFIER_SIZE_PX,
  PHOTO_MAGNIFIER_ZOOM,
  PHOTO_SAMPLE_SIDE,
  PROJECT_PHOTO_TYPES,
} from '../constants';
import type { ProjectPhotoColor, ProjectPhotoColorInput, ProjectStepPaint } from '../types';

export type Rect = { left: number; top: number; width: number; height: number };
export type Point = { x: number; y: number };
export type MagnifierPlacement = { left: number; top: number; placement: 'above' | 'below' };
export type PhotoUploadErrorKey =
  | 'notAPhoto'
  | 'tooBig'
  | 'tooManyPhotos'
  | 'tooOften'
  | 'unavailable'
  | 'noConnection'
  | 'uploadFailed';

const PIXEL_BYTES = 4; // RGBA
const DARK_LUMINANCE_THRESHOLD = 0.55;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Whether the browser reports an image MIME type accepted by the project photo endpoint. */
export function isAcceptedPhotoType(type: string): boolean {
  return (PROJECT_PHOTO_TYPES as readonly string[]).includes(type);
}

/**
 * Computes the rendered image rectangle inside an `object-contain` container so pointer coordinates, pins and the
 * magnifier line up with the visible pixels rather than the surrounding letterbox area.
 */
export function fitContainRect(
  containerWidth: number,
  containerHeight: number,
  imageWidth: number,
  imageHeight: number,
): Rect {
  if (containerWidth <= 0 || containerHeight <= 0 || imageWidth <= 0 || imageHeight <= 0) {
    return { left: 0, top: 0, width: 0, height: 0 };
  }
  const scale = Math.min(containerWidth / imageWidth, containerHeight / imageHeight);
  const width = imageWidth * scale;
  const height = imageHeight * scale;
  return {
    left: (containerWidth - width) / 2,
    top: (containerHeight - height) / 2,
    width,
    height,
  };
}

/**
 * Converts client pointer coordinates to normalized photo coordinates (0..1).
 * Returns `null` when outside the fitted image unless `clamp` is true (used while dragging near edges).
 */
export function clientToPhotoPoint(
  clientX: number,
  clientY: number,
  containerRect: Rect,
  imageWidth: number,
  imageHeight: number,
  options: { clamp?: boolean } = {},
): Point | null {
  const fitted = fitContainRect(containerRect.width, containerRect.height, imageWidth, imageHeight);
  if (fitted.width <= 0 || fitted.height <= 0) return null;

  const relX = clientX - containerRect.left - fitted.left;
  const relY = clientY - containerRect.top - fitted.top;
  if (!options.clamp && (relX < 0 || relX > fitted.width || relY < 0 || relY > fitted.height)) {
    return null;
  }

  return {
    x: clamp(relX / fitted.width, 0, 1),
    y: clamp(relY / fitted.height, 0, 1),
  };
}

/** Converts normalized photo coordinates (0..1) to pixel coordinates inside the `object-contain` container. */
export function normalizedPhotoToContainer(
  point: Point,
  containerWidth: number,
  containerHeight: number,
  imageWidth: number,
  imageHeight: number,
): Point {
  const fitted = fitContainRect(containerWidth, containerHeight, imageWidth, imageHeight);
  return {
    x: fitted.left + clamp(point.x, 0, 1) * fitted.width,
    y: fitted.top + clamp(point.y, 0, 1) * fitted.height,
  };
}

/** Moves a normalized photo point by `(dx, dy)` and clamps it to `[0, 1]`. */
export function moveNormalizedPoint(point: Point, dx: number, dy: number): Point {
  return {
    x: clamp(point.x + dx, 0, 1),
    y: clamp(point.y + dy, 0, 1),
  };
}

/**
 * Averages an RGBA pixel square (`side` x `side`, default 7x7) centered on normalized `(x, y)` of the photo.
 * Clamps the sampling window at edges so corner spots still produce an accurate average without reading out of bounds.
 */
export function sampleAverageColor(
  pixels: ArrayLike<number>,
  imageWidth: number,
  imageHeight: number,
  x: number,
  y: number,
  side = PHOTO_SAMPLE_SIDE,
): Rgb {
  if (imageWidth <= 0 || imageHeight <= 0 || pixels.length < PIXEL_BYTES) {
    return { r: 0, g: 0, b: 0 };
  }

  const cx = clamp(Math.round(clamp(x, 0, 1) * (imageWidth - 1)), 0, imageWidth - 1);
  const cy = clamp(Math.round(clamp(y, 0, 1) * (imageHeight - 1)), 0, imageHeight - 1);
  const radius = Math.floor(Math.max(1, side) / 2);

  const startX = Math.max(0, cx - radius);
  const endX = Math.min(imageWidth - 1, cx + radius);
  const startY = Math.max(0, cy - radius);
  const endY = Math.min(imageHeight - 1, cy + radius);

  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let count = 0;

  for (let py = startY; py <= endY; py++) {
    const rowOffset = py * imageWidth;
    for (let px = startX; px <= endX; px++) {
      const idx = (rowOffset + px) * PIXEL_BYTES;
      sumR += pixels[idx] ?? 0;
      sumG += pixels[idx + 1] ?? 0;
      sumB += pixels[idx + 2] ?? 0;
      count += 1;
    }
  }

  if (count === 0) return { r: 0, g: 0, b: 0 };
  return {
    r: Math.round(sumR / count),
    g: Math.round(sumG / count),
    b: Math.round(sumB / count),
  };
}

/**
 * Places the round magnifier above the pointer so a finger does not hide it, flipping below near the top edge.
 * Horizontal position stays clamped inside the container with `margin`.
 */
export function magnifierPosition(
  pointerX: number,
  pointerY: number,
  containerWidth: number,
  containerHeight: number,
  magnifierSize = PHOTO_MAGNIFIER_SIZE_PX,
  offset = PHOTO_MAGNIFIER_OFFSET_PX,
  margin = PHOTO_MAGNIFIER_EDGE_MARGIN_PX,
): MagnifierPlacement {
  const maxLeft = Math.max(margin, containerWidth - magnifierSize - margin);
  const left = clamp(pointerX - magnifierSize / 2, margin, maxLeft);

  const aboveTop = pointerY - offset - magnifierSize;
  if (aboveTop >= margin) {
    return { left, top: aboveTop, placement: 'above' };
  }

  const maxTop = Math.max(margin, containerHeight - magnifierSize - margin);
  const belowTop = clamp(pointerY + offset, margin, maxTop);
  return { left, top: belowTop, placement: 'below' };
}

/**
 * Computes the source rectangle on the full-resolution offscreen canvas drawn into the magnifier canvas at `zoom`x.
 * Keeps the sampled point centered under the magnifier crosshair even near image borders.
 */
export function magnifierSourceRect(
  imageWidth: number,
  imageHeight: number,
  point: Point,
  displayedWidth: number,
  magnifierSize = PHOTO_MAGNIFIER_SIZE_PX,
  zoom = PHOTO_MAGNIFIER_ZOOM,
): Rect {
  const naturalPerCss = displayedWidth > 0 ? imageWidth / displayedWidth : 1;
  const side = (magnifierSize / Math.max(1, zoom)) * naturalPerCss;
  const cx = clamp(point.x, 0, 1) * imageWidth;
  const cy = clamp(point.y, 0, 1) * imageHeight;
  return {
    left: cx - side / 2,
    top: cy - side / 2,
    width: side,
    height: side,
  };
}

/** True when a hex color is dark enough to need white text on top (for numbered photo pins). */
export function isDarkHex(hex: string): boolean {
  const rgb = parseHex(hex);
  if (!rgb) return true;
  const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  return luminance < DARK_LUMINANCE_THRESHOLD;
}

/** Converts saved photo colors into the PUT /projects/{id}/photos/{photoId}/colors request array. */
export function photoColorsToInputs(colors: readonly ProjectPhotoColor[]): ProjectPhotoColorInput[] {
  return colors.map((color) => ({
    x: color.x,
    y: color.y,
    hexCode: color.hexCode,
    paintId: color.paint?.paintId ?? null,
  }));
}

/** Builds an optimistic ProjectStepPaintDto from a PaintMatchDto when the user taps "Use this paint". */
export function matchToPhotoPaint(match: PaintMatch): ProjectStepPaint {
  return {
    paintId: match.paintId,
    name: match.name,
    nameEs: null,
    brand: match.brand,
    brandCode: null,
    hexCode: match.hexCode,
    inExistences: match.inExistences ?? false,
  };
}

/** Maps a photo upload error to a plain-language message key under `projects.photos.errors`. */
export function photoUploadErrorKey(error: unknown, isOnline = true): PhotoUploadErrorKey {
  if (!isOnline) return 'noConnection';
  if (isAxiosError(error)) {
    if (!error.response) return 'noConnection';
    const status = error.response.status;
    if (status === 409) return 'tooManyPhotos';
    if (status === 413) return 'tooBig';
    if (status === 429) return 'tooOften';
    if (status === 503) return 'unavailable';
    if (status === 400 || status === 415) return 'notAPhoto';
  }
  return 'uploadFailed';
}
