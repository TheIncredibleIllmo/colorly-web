import { CALIBRATION_TTL_MS } from '../constants';
import type { Rgb } from './extractColor';

/**
 * White-reference calibration for Match: a plain white card in the same light as the paint tells us how the phone's
 * white balance and exposure shifted the colors, so each capture can be corrected back. Done in linear light.
 * Design: colorly-web/docs/camera-color-extraction.md, "Improvement 2".
 */

/** A paper white, sRGB 242 (about L* 95). The reference is mapped to this. */
const PAPER_WHITE = 242;
const PIXEL_BYTES = 4; // RGBA
/** The brightest and darkest share of the reference pixels are dropped: glare and shadow. */
const TRIM_SHARE = 0.1;
/** A reference clipped above this on any channel was lit too brightly to measure. */
export const REFERENCE_MAX_CHANNEL = 250;
/** Below this on any channel the card was too dark to measure. */
export const REFERENCE_MIN_CHANNEL = 60;
/** A channel may differ from the others by at most this share of the largest before the card does not look white. */
export const REFERENCE_MAX_CHANNEL_RATIO = 0.35;

export type Gains = { r: number; g: number; b: number };

export type ReferenceProblem = 'too-bright' | 'too-dark' | 'not-white';

export function toLinear(channel: number): number {
  const s = channel / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function toSrgb(linear: number): number {
  const s = linear <= 0.0031308 ? linear * 12.92 : 1.055 * linear ** (1 / 2.4) - 0.055;
  return Math.round(255 * Math.min(1, Math.max(0, s)));
}

const PAPER_WHITE_LINEAR = toLinear(PAPER_WHITE);

/**
 * The card's color from RGBA pixels: the mean of the pixels left after dropping the darkest and brightest 10 % by
 * luminance. Returns null when there are no pixels.
 */
export function referenceColor(pixels: ArrayLike<number>): Rgb | null {
  const count = Math.floor(pixels.length / PIXEL_BYTES);
  if (count === 0) return null;
  const sorted = Array.from({ length: count }, (_, i) => {
    const o = i * PIXEL_BYTES;
    return { r: pixels[o], g: pixels[o + 1], b: pixels[o + 2], l: 0.2126 * pixels[o] + 0.7152 * pixels[o + 1] + 0.0722 * pixels[o + 2] };
  }).sort((a, b) => a.l - b.l);
  const trim = Math.floor(count * TRIM_SHARE);
  const kept = sorted.slice(trim, count - trim);
  const n = kept.length;
  const sum = kept.reduce((acc, p) => ({ r: acc.r + p.r, g: acc.g + p.g, b: acc.b + p.b }), { r: 0, g: 0, b: 0 });
  return { r: sum.r / n, g: sum.g / n, b: sum.b / n };
}

/** Why the reference cannot be used, or null when it can. */
export function referenceProblem(reference: Rgb): ReferenceProblem | null {
  const channels = [reference.r, reference.g, reference.b];
  if (Math.max(...channels) > REFERENCE_MAX_CHANNEL) return 'too-bright';
  if (Math.min(...channels) < REFERENCE_MIN_CHANNEL) return 'too-dark';
  const largest = Math.max(...channels);
  if ((largest - Math.min(...channels)) / largest > REFERENCE_MAX_CHANNEL_RATIO) return 'not-white';
  return null;
}

/** Per-channel gains that map the reference to paper white, in linear light. */
export function gainsFromReference(reference: Rgb): Gains {
  return {
    r: PAPER_WHITE_LINEAR / toLinear(reference.r),
    g: PAPER_WHITE_LINEAR / toLinear(reference.g),
    b: PAPER_WHITE_LINEAR / toLinear(reference.b),
  };
}

/** Corrects a captured color with the gains. */
export function applyGains(color: Rgb, gains: Gains): Rgb {
  return {
    r: toSrgb(toLinear(color.r) * gains.r),
    g: toSrgb(toLinear(color.g) * gains.g),
    b: toSrgb(toLinear(color.b) * gains.b),
  };
}

/** A calibration made at `madeAt` (ms since 1970) still holds at `now`: the light has not had time to change. */
export function calibrationHolds(madeAt: number, now: number): boolean {
  return now - madeAt < CALIBRATION_TTL_MS;
}
