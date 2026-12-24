import type { HarmonyType } from './lib/harmonies';

/** Starting base color when the address carries none: a mid-bright crimson so the wheel opens vivid. */
export const DEFAULT_WHEEL_HEX = '#C83E3B';

/** Harmony selected when the address carries none or an unknown value. */
export const DEFAULT_HARMONY: HarmonyType = 'complementary';

/** Query parameter storing the chosen harmony in the URL. */
export const HARMONY_PARAM = 'harmony';

/** How long to wait after the last wheel or brightness change before asking the API for matching paints. */
export const MATCH_DEBOUNCE_MS = 300;

/** Closest paints requested for each color of the palette. */
export const MATCHES_PER_COLOR = 3;

/** Degrees one Left/Right key press turns the base marker. */
export const WHEEL_STEP_DEG = 1;
/** Degrees Shift+Left/Right turns the base marker. */
export const WHEEL_SHIFT_STEP_DEG = 10;
/** Saturation change per Up/Down key press on the base marker. */
export const WHEEL_SAT_STEP = 0.05;
/** Saturation change per Shift+Up/Down key press on the base marker. */
export const WHEEL_SAT_SHIFT_STEP = 0.1;

/** Degrees between consecutive entries of WHEEL_SCREEN_HUES. */
export const WHEEL_GRADIENT_STEP_DEG = 15;

export const BRIGHTNESS_MIN = 0;
export const BRIGHTNESS_MAX = 100;
export const HEX_INPUT_MAX_LENGTH = 7;
