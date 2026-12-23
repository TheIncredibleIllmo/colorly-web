// Defaults for the scanner feature.

/** How long a barcode must stay out of sight (or replaced by another) before it can count again in rapid scan. */
export const RAPID_SCAN_COOLDOWN_MS = 1_500;

/** How many recently scanned pots stay visible in the rapid scan history list. */
export const RAPID_SCAN_HISTORY_LIMIT = 8;

/** Short vibration pulse (ms) when rapid scan counts a pot. */
export const RAPID_SCAN_VIBRATE_MS = 50;
