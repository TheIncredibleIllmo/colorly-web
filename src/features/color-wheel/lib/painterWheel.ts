import type { Rgb } from '@/features/camera-match/lib/extractColor';
import { hexOf, parseHex } from '@/features/camera-match/lib/hexCode';

/**
 * The painter's color wheel: red, yellow and blue a third of a turn apart, so red faces green, blue faces orange and yellow
 * faces purple. A screen's own wheel puts cyan opposite red. The API uses the same table for a paint's harmonies
 * (Colorly.Core/PainterWheel.cs in colorly-api); tests on both sides hold the same values.
 */
const FULL_TURN = 360;
const CHANNEL_MAX = 255;
const STEP = 15;

/** The screen hue (HSV) at every 15 degrees of the painter's wheel. Between two entries it is a straight line. */
export const WHEEL_SCREEN_HUES = [
  0, 8, 17, 26, 34, 41, 48, 54, 60, 81, 103, 123, 138, 155, 171, 187, 204, 219, 234, 251, 267, 282, 298, 329, 360,
] as const;

/** A place on the wheel: the angle in degrees (0 is red, clockwise), the distance from the center (0 to 1) and the brightness (0 to 1). */
export type WheelColor = { angle: number; saturation: number; value: number };

export const wrapDegrees = (degrees: number) => ((degrees % FULL_TURN) + FULL_TURN) % FULL_TURN;

/** Where a screen hue sits on the painter's wheel, in degrees. */
export function fromScreenHue(hue: number): number {
  const wrapped = wrapDegrees(hue);
  let i = 1;
  while (WHEEL_SCREEN_HUES[i] < wrapped) i++;
  const [before, after] = [WHEEL_SCREEN_HUES[i - 1], WHEEL_SCREEN_HUES[i]];
  return (i - 1 + (wrapped - before) / (after - before)) * STEP;
}

/** The screen hue at an angle of the painter's wheel. */
export function toScreenHue(angle: number): number {
  const position = wrapDegrees(angle) / STEP;
  const i = Math.floor(position);
  return WHEEL_SCREEN_HUES[i] + (WHEEL_SCREEN_HUES[i + 1] - WHEEL_SCREEN_HUES[i]) * (position - i);
}

/** Where a color sits on the wheel. A grey has no hue, so it sits in the center at angle 0. */
export function toWheel({ r, g, b }: Rgb): WheelColor {
  const max = Math.max(r, g, b);
  const range = max - Math.min(r, g, b);
  let hue = 0;
  if (range > 0) {
    if (max === r) hue = (g - b) / range;
    else if (max === g) hue = (b - r) / range + 2;
    else hue = (r - g) / range + 4;
  }
  return { angle: fromScreenHue(hue * 60), saturation: max === 0 ? 0 : range / max, value: max / CHANNEL_MAX };
}

/** The color at a place on the wheel. */
export function fromWheel({ angle, saturation, value }: WheelColor): Rgb {
  const hue = toScreenHue(angle);
  const channel = (offset: number) => {
    const k = (offset + hue / 60) % 6;
    return Math.round((value - value * saturation * Math.min(Math.max(Math.min(k, 4 - k), 0), 1)) * CHANNEL_MAX);
  };
  return { r: channel(5), g: channel(3), b: channel(1) };
}

export const wheelHex = (color: WheelColor) => hexOf(fromWheel(color));

/** The wheel place of a `#RRGGBB` code, or null when it is not one. */
export function wheelOfHex(hex: string): WheelColor | null {
  const rgb = parseHex(hex);
  return rgb && toWheel(rgb);
}
