import { ROUTES, WHEEL_HEX_PARAM } from '@/config/routes';
import { DEFAULT_HARMONY, HARMONY_PARAM, WHEEL_GRADIENT_STEP_DEG } from '../constants';
import { HARMONY_TYPES, type HarmonyType } from './harmonies';
import { WHEEL_SCREEN_HUES, wrapDegrees } from './painterWheel';

const RAD_PER_DEG = Math.PI / 180;
const DEG_PER_RAD = 180 / Math.PI;
const CENTER_PCT = 50;

/**
 * Conic gradient of the painter's wheel at full saturation and brightness, 0 degrees (red) at the top, clockwise.
 * Combined with a white radial center and a black opacity overlay, every pixel matches HSV on the painter's wheel.
 */
export const WHEEL_CONIC_GRADIENT = `conic-gradient(from 0deg, ${WHEEL_SCREEN_HUES.map(
  (hue, index) => `hsl(${hue} 100% 50%) ${index * WHEEL_GRADIENT_STEP_DEG}deg`,
).join(', ')})`;

/** Position inside the wheel in percentages (0..100), with 0 degrees at the top and clockwise. */
export function wheelPoint(angle: number, saturation: number): { x: number; y: number } {
  const clamped = Math.min(1, Math.max(0, saturation));
  const radians = wrapDegrees(angle) * RAD_PER_DEG;
  return {
    x: CENTER_PCT + Math.sin(radians) * clamped * CENTER_PCT,
    y: CENTER_PCT - Math.cos(radians) * clamped * CENTER_PCT,
  };
}

/** Converts a pointer position over the wheel's bounding box to its angle (0..360) and saturation (0..1). */
export function pointerToWheel(
  clientX: number,
  clientY: number,
  rect: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>,
): { angle: number; saturation: number } {
  const radius = Math.min(rect.width, rect.height) / 2;
  if (radius <= 0) return { angle: 0, saturation: 0 };
  const dx = clientX - (rect.left + rect.width / 2);
  const dy = clientY - (rect.top + rect.height / 2);
  if (dx === 0 && dy === 0) return { angle: 0, saturation: 0 };
  const angle = wrapDegrees(Math.atan2(dx, -dy) * DEG_PER_RAD);
  const saturation = Math.min(1, Math.hypot(dx, dy) / radius);
  return { angle, saturation };
}

export function isHarmonyType(value: string | null | undefined): value is HarmonyType {
  return typeof value === 'string' && (HARMONY_TYPES as readonly string[]).includes(value);
}

export function parseHarmonyParam(value: string | null | undefined): HarmonyType {
  return isHarmonyType(value) ? value : DEFAULT_HARMONY;
}

/** Builds the /match/wheel route carrying both the base hex and the chosen harmony. */
export function colorWheelUrl(hex: string, harmony: HarmonyType): string {
  const cleanHex = hex.replace(/^#/, '').toUpperCase();
  return `${ROUTES.colorWheel}?${WHEEL_HEX_PARAM}=${encodeURIComponent(cleanHex)}&${HARMONY_PARAM}=${encodeURIComponent(harmony)}`;
}

/** Keeps defined paint IDs in palette order without repeats, for starting a project from the palette. */
export function uniquePaintIds(ids: readonly (number | undefined)[]): number[] {
  const seen = new Set<number>();
  const unique: number[] = [];
  for (const id of ids) {
    if (id !== undefined && !seen.has(id)) {
      seen.add(id);
      unique.push(id);
    }
  }
  return unique;
}
