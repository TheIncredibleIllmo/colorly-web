// Camera color extraction. The numbers and why: docs/camera-color-extraction.md.

/** Frames averaged per capture, so sensor noise and flicker from artificial light cancel out. */
export const CAPTURE_FRAMES = 5;
/** Pause between those frames; 5 frames about 100 ms apart make about half a second in all. */
export const CAPTURE_FRAME_GAP_MS = 100;
/** Pixels are grouped by their top 4 bits per channel to find the dominant color; only the group is coarse, the reported color is the real mean of its pixels. */
export const COLOR_BUCKET_SHIFT = 4;
/** The guide box's side, as a fraction of the shorter side of the frame. */
export const GUIDE_BOX_RATIO = 0.2;
/** If the average color moved more than this (0 to 255) between frames, the camera or the subject moved: ask to hold still. */
export const HOLD_STILL_MAX_SPREAD = 12;
/** How many matches the API returns and the screen lists. */
export const MATCH_RESULT_COUNT = 10;
/** A scanned pot's equivalents shown under it. */
export const SCAN_EQUIVALENT_COUNT = 3;
/** The shortest and longest digits of a barcode (EAN-8 to GTIN-14); anything else typed is a brand code. */
export const BARCODE_MIN_DIGITS = 8;
export const BARCODE_MAX_DIGITS = 14;
/** The longest code the box takes. */
export const MAX_CODE_LENGTH = 64;
/** A phone-class device: the camera screen needs a rear camera held by hand, which a coarse pointer implies. */
export const PHONE_MEDIA_QUERY = '(pointer: coarse)';
/** A white-reference calibration is only good for the light it was made in: it lapses after this long (10 minutes). */
export const CALIBRATION_TTL_MS = 10 * 60 * 1000;
/** Match screen tabs in display order; Scan pot is first and selected by default. */
export const MATCH_MODES = ['scan', 'read', 'measure'] as const;
export type MatchMode = (typeof MATCH_MODES)[number];
export const DEFAULT_MATCH_MODE: MatchMode = 'scan';
