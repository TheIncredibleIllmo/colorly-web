'use client';

import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { WHEEL_SAT_SHIFT_STEP, WHEEL_SAT_STEP, WHEEL_SHIFT_STEP_DEG, WHEEL_STEP_DEG } from '../constants';
import type { HarmonyColor } from '../lib/harmonies';
import { type WheelColor, wrapDegrees } from '../lib/painterWheel';
import { pointerToWheel, WHEEL_CONIC_GRADIENT, wheelPoint } from '../lib/wheelGeometry';

interface ColorWheelCanvasProps {
  color: WheelColor;
  palette: readonly HarmonyColor[];
  onChange: (next: WheelColor) => void;
  onCommit: (next: WheelColor) => void;
}

/**
 * CSS-only painter's color wheel (conic gradient + radial white center + black brightness layer) with draggable
 * markers joined by lines from the center and a keyboard-accessible slider on the base marker.
 */
export function ColorWheelCanvas({ color, palette, onChange, onCommit }: ColorWheelCanvasProps) {
  const t = useTranslations('wheel');
  const draggingRef = useRef(false);
  const dragOffsetRef = useRef(0);
  const latestColorRef = useRef(color);

  const visibleMarkers = palette.filter(
    (entry): entry is HarmonyColor & { offset: number } => entry.offset !== undefined,
  );
  const baseMarker = visibleMarkers[0];
  const harmonyMarkers = visibleMarkers.slice(1);
  const baseHex = baseMarker?.hex ?? '#000000';

  const updateFromPointer = (element: HTMLDivElement, clientX: number, clientY: number) => {
    const { angle, saturation } = pointerToWheel(clientX, clientY, element.getBoundingClientRect());
    const next: WheelColor = {
      angle: wrapDegrees(angle - dragOffsetRef.current),
      saturation,
      value: color.value,
    };
    latestColorRef.current = next;
    onChange(next);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;
    const offsetAttr = target?.closest<HTMLElement>('[data-offset]')?.dataset.offset;
    dragOffsetRef.current = offsetAttr !== undefined ? Number(offsetAttr) : 0;
    draggingRef.current = true;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    updateFromPointer(event.currentTarget, event.clientX, event.clientY);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateFromPointer(event.currentTarget, event.clientX, event.clientY);
  };

  const finishDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    onCommit(latestColorRef.current);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const angleStep = event.shiftKey ? WHEEL_SHIFT_STEP_DEG : WHEEL_STEP_DEG;
    const satStep = event.shiftKey ? WHEEL_SAT_SHIFT_STEP : WHEEL_SAT_STEP;
    let next: WheelColor | null = null;
    if (event.key === 'ArrowRight') next = { ...color, angle: wrapDegrees(color.angle + angleStep) };
    else if (event.key === 'ArrowLeft') next = { ...color, angle: wrapDegrees(color.angle - angleStep) };
    else if (event.key === 'ArrowUp') next = { ...color, saturation: Math.min(1, color.saturation + satStep) };
    else if (event.key === 'ArrowDown') next = { ...color, saturation: Math.max(0, color.saturation - satStep) };
    if (!next) return;
    event.preventDefault();
    latestColorRef.current = next;
    onChange(next);
  };

  const handleKeyUp = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft' || event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      onCommit(latestColorRef.current);
    }
  };

  const basePoint = wheelPoint(color.angle, color.saturation);

  return (
    <div
      className="relative mx-auto aspect-square w-full max-w-88 cursor-crosshair touch-none select-none rounded-full border"
      aria-label={t('wheelLabel')}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      data-testid="wheel-surface"
    >
      {/* Hue disc, radial white center and brightness overlay mirror HSV on the painter's wheel. */}
      <div
        className="pointer-events-none absolute inset-0 rounded-full"
        style={{ backgroundImage: WHEEL_CONIC_GRADIENT }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 rounded-full"
        style={{ backgroundImage: 'radial-gradient(circle closest-side, #ffffff 0%, transparent 100%)' }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 rounded-full bg-black"
        style={{ opacity: 1 - color.value }}
        aria-hidden="true"
      />

      {/* Thin dual-stroke lines from center to each marker stay legible over light and dark areas. */}
      <svg
        viewBox="0 0 100 100"
        className="pointer-events-none absolute inset-0 size-full"
        aria-hidden="true"
      >
        {visibleMarkers.map((marker, index) => {
          const point = wheelPoint(color.angle + marker.offset, color.saturation);
          return (
            <g key={`${marker.role}-${marker.offset}-${index}`}>
              <line x1="50" y1="50" x2={point.x} y2={point.y} stroke="rgba(0,0,0,0.45)" strokeWidth="1.2" />
              <line x1="50" y1="50" x2={point.x} y2={point.y} stroke="rgba(255,255,255,0.9)" strokeWidth="0.6" />
            </g>
          );
        })}
        <circle cx="50" cy="50" r="1.2" fill="#ffffff" stroke="rgba(0,0,0,0.55)" strokeWidth="0.5" />
      </svg>

      {harmonyMarkers.map((marker, index) => {
        const point = wheelPoint(color.angle + marker.offset, color.saturation);
        return (
          <div
            key={`${marker.role}-${marker.offset}-${index}`}
            data-offset={marker.offset}
            data-testid={`wheel-marker-${index + 1}`}
            aria-hidden="true"
            className="absolute flex size-10 -translate-x-1/2 -translate-y-1/2 cursor-grab items-center justify-center active:cursor-grabbing"
            style={{ left: `${point.x}%`, top: `${point.y}%` }}
          >
            <span
              className="size-5 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(0,0,0,0.75)]"
              style={{ backgroundColor: marker.hex }}
            />
          </div>
        );
      })}

      {/* Base marker is larger and acts as the keyboard slider for hue (Left/Right) and saturation (Up/Down). */}
      <div
        role="slider"
        tabIndex={0}
        aria-label={t('wheelSliderLabel')}
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(color.angle)}
        aria-valuetext={t('wheelValueText', {
          hex: baseHex,
          angle: Math.round(color.angle),
          saturation: Math.round(color.saturation * 100),
        })}
        data-offset={0}
        data-testid="wheel-base-marker"
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        className="absolute flex size-10 -translate-x-1/2 -translate-y-1/2 cursor-grab items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring active:cursor-grabbing"
        style={{ left: `${basePoint.x}%`, top: `${basePoint.y}%` }}
      >
        <span
          className="size-7 rounded-full border-[3px] border-white shadow-[0_0_0_1.5px_rgba(0,0,0,0.8)]"
          style={{ backgroundColor: baseHex }}
        />
      </div>
    </div>
  );
}
