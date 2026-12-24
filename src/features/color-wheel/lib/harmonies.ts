import { hexOf, parseHex } from '@/features/camera-match/lib/hexCode';
import { type WheelColor, wheelHex, wrapDegrees } from './painterWheel';

/** The ways to build a palette from one color, in the order they are offered. */
export const HARMONY_TYPES = ['complementary', 'splitComplementary', 'analogous', 'triadic', 'tetradic', 'shades'] as const;
export type HarmonyType = (typeof HARMONY_TYPES)[number];

/** What a color does in the palette; the names shown are in the `wheel.roles` messages. */
export type HarmonyRole = 'base' | 'complementary' | 'accent' | 'neighbor' | 'deepShadow' | 'shadow' | 'light' | 'highlight';

/** One color of the palette. `offset` is its turn from the base on the wheel; shades have none, they share the base's place. */
export type HarmonyColor = { role: HarmonyRole; hex: string; offset?: number };

const TURNS: Record<Exclude<HarmonyType, 'shades'>, readonly { role: HarmonyRole; offset: number }[]> = {
  complementary: [{ role: 'complementary', offset: 180 }],
  splitComplementary: [{ role: 'accent', offset: 150 }, { role: 'accent', offset: 210 }],
  analogous: [{ role: 'neighbor', offset: 330 }, { role: 'neighbor', offset: 30 }],
  triadic: [{ role: 'accent', offset: 120 }, { role: 'accent', offset: 240 }],
  tetradic: [{ role: 'accent', offset: 90 }, { role: 'complementary', offset: 180 }, { role: 'accent', offset: 270 }],
};

/** How far each shade goes toward black or white, darkest first: what a painter uses from the recess to the edge. */
const SHADES: readonly { role: HarmonyRole; toward: 0 | 255; amount: number }[] = [
  { role: 'deepShadow', toward: 0, amount: 0.6 },
  { role: 'shadow', toward: 0, amount: 0.3 },
  { role: 'light', toward: 255, amount: 0.25 },
  { role: 'highlight', toward: 255, amount: 0.5 },
];

/** The palette for a base color: the base first, then the colors its harmony adds. */
export function harmonyColors(base: WheelColor, type: HarmonyType): HarmonyColor[] {
  const hex = wheelHex(base);
  const first: HarmonyColor = { role: 'base', hex, offset: 0 };
  if (type !== 'shades') {
    return [first, ...TURNS[type].map(({ role, offset }) => ({
      role, offset, hex: wheelHex({ ...base, angle: wrapDegrees(base.angle + offset) }),
    }))];
  }
  const rgb = parseHex(hex)!;
  const mix = (channel: number, toward: number, amount: number) => channel + (toward - channel) * amount;
  return [first, ...SHADES.map(({ role, toward, amount }) => ({
    role, hex: hexOf({ r: mix(rgb.r, toward, amount), g: mix(rgb.g, toward, amount), b: mix(rgb.b, toward, amount) }),
  }))];
}
