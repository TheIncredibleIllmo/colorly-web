import type { Rgb } from './extractColor';

const CHANNEL_MAX = 255;
const HEX_BASE = 16;
const HEX_DIGITS = 2;
const HEX_SIX_DIGITS = /^[0-9A-Fa-f]{6}$/;

/** One channel as two hex digits, clamped to 0..255 and rounded, so a measured value always reads as a valid code. */
function channelHex(value: number): string {
  const clamped = Math.min(CHANNEL_MAX, Math.max(0, Math.round(value)));
  return clamped.toString(HEX_BASE).padStart(HEX_DIGITS, '0');
}

/** The color as the hex code a person can read and match against a paint's code: `#A1B2C3`. */
export function hexOf({ r, g, b }: Rgb): string {
  return `#${channelHex(r)}${channelHex(g)}${channelHex(b)}`.toUpperCase();
}

/** Validates a 6-digit hex color (with or without a leading `#`) and returns `#RRGGBB`, or null when invalid. */
export function normalizeHex(value: string | null | undefined): string | null {
  if (!value) return null;
  const digits = value.trim().replace(/^#/, '');
  return HEX_SIX_DIGITS.test(digits) ? `#${digits.toUpperCase()}` : null;
}

/** Parses a 6-digit hex color (with or without `#`) into RGB channels, or null when invalid. */
export function parseHex(value: string | null | undefined): Rgb | null {
  const hex = normalizeHex(value);
  if (!hex) return null;
  return {
    r: Number.parseInt(hex.slice(1, 3), HEX_BASE),
    g: Number.parseInt(hex.slice(3, 5), HEX_BASE),
    b: Number.parseInt(hex.slice(5, 7), HEX_BASE),
  };
}
