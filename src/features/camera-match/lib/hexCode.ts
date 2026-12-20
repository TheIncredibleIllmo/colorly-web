import type { Rgb } from './extractColor';

const CHANNEL_MAX = 255;
const HEX_BASE = 16;
const HEX_DIGITS = 2;

/** One channel as two hex digits, clamped to 0..255 and rounded, so a measured value always reads as a valid code. */
function channelHex(value: number): string {
  const clamped = Math.min(CHANNEL_MAX, Math.max(0, Math.round(value)));
  return clamped.toString(HEX_BASE).padStart(HEX_DIGITS, '0');
}

/** The color as the hex code a person can read and match against a paint's code: `#A1B2C3`. */
export function hexOf({ r, g, b }: Rgb): string {
  return `#${channelHex(r)}${channelHex(g)}${channelHex(b)}`.toUpperCase();
}
