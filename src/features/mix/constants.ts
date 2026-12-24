// Mix paints limits. They mirror the API's validator (colorly-api: MixPaints.cs); the API has the last word.

export const MIN_MIX_PAINTS = 2;
export const MAX_MIX_PAINTS = 6;
export const MIN_MIX_PARTS = 1;
export const MAX_MIX_PARTS = 20;
export const DEFAULT_MIX_PARTS = 1;
/** Delay before calling POST /paints/mix while adjusting parts or adding paints. */
export const MIX_DEBOUNCE_MS = 400;
/** Fallback hex for the native color input when the hex field is blank or incomplete. */
export const DEFAULT_TARGET_PICKER_HEX = '#000000';

export const MIX_QUERY_KEY = ['paints', 'mix'] as const;
