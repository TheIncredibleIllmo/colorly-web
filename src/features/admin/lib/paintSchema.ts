import { z } from 'zod';

export const HEX_PATTERN = /^#[0-9A-Fa-f]{6}$/;
export const DEFAULT_PICKER_HEX = '#000000';
export const MAX_PAINT_NAME_LENGTH = 128;
export const MAX_PAINT_TEXT_LENGTH = 64;
/** The API's limits on bottles and other barcodes (colorly-api: PaintFields.cs). */
export const MAX_PACKAGES = 10;
export const MAX_OTHER_BARCODES = 20;
export const MAX_VOLUME_ML = 5000;
export const BARCODE_PATTERN = /^\d{6,14}$/;
const VOLUME_PATTERN = /^\d+([.,]\d)?$/;

/** Normalizes a hex text value for `<input type="color">`, falling back when blank or incomplete. */
export function colorPickerValue(hex: string | undefined): string {
  const trimmed = hex?.trim() ?? '';
  return HEX_PATTERN.test(trimmed) ? trimmed.toLowerCase() : DEFAULT_PICKER_HEX;
}

export type PaintConflictField = 'barcode' | 'brandCode' | 'name' | 'unknown';

/**
 * Inspects a failed paint write for a 409 ProblemDetails response (colorly-api: PaintWrites.ToError).
 * Returns which field conflicted when `detail` identifies it, `'unknown'` for an unrecognized 409, or `null` otherwise.
 */
export function parsePaintConflict(error: unknown): PaintConflictField | null {
  const response = (error as { response?: { status?: number; data?: { detail?: unknown } } } | null)?.response;
  if (response?.status !== 409) return null;
  const detail = typeof response.data?.detail === 'string' ? response.data.detail : '';
  if (/barcode/i.test(detail)) return 'barcode';
  if (/\bcode\b/i.test(detail)) return 'brandCode';
  if (/\bname\b/i.test(detail)) return 'name';
  return 'unknown';
}

const packageSchema = z.object({
  volumeMl: z.string().trim().refine((volume) => {
    if (volume === '') return true;
    return VOLUME_PATTERN.test(volume) && Number(volume.replace(',', '.')) > 0 && Number(volume.replace(',', '.')) <= MAX_VOLUME_ML;
  }, 'volumeInvalid'),
  packageCode: z.string().trim().max(MAX_PAINT_TEXT_LENGTH, 'tooLong'),
  barcode: z.string().trim().refine((barcode) => barcode === '' || BARCODE_PATTERN.test(barcode), 'barcodeInvalid'),
  /** The import worked this barcode out; shown as a hint, never sent. */
  barcodeDerived: z.boolean().optional(),
});

export type PackageForm = z.infer<typeof packageSchema>;

const otherBarcodeSchema = z.object({
  value: z.string().trim().refine((barcode) => barcode === '' || BARCODE_PATTERN.test(barcode), 'barcodeInvalid'),
});

export type OtherBarcodeForm = z.infer<typeof otherBarcodeSchema>;

const optionalText = z.string().trim().max(MAX_PAINT_TEXT_LENGTH, 'tooLong');

/** What the Admin enters for a paint. A blank hex is a clear product (a varnish, a medium). */
export const paintSchema = z.object({
  brandId: z.number('brandRequired').int().positive('brandRequired'),
  name: z.string().trim().min(1, 'nameRequired').max(MAX_PAINT_NAME_LENGTH, 'tooLong'),
  nameEs: optionalText,
  hexCode: z.string().trim().refine((hex) => hex === '' || HEX_PATTERN.test(hex), 'hexInvalid'),
  brandCode: optionalText,
  category: optionalText,
  finish: optionalText,
  isDiscontinued: z.boolean(),
  packages: z.array(packageSchema).max(MAX_PACKAGES, 'tooManyBottles'),
  otherBarcodes: z.array(otherBarcodeSchema).max(MAX_OTHER_BARCODES, 'tooManyOtherBarcodes'),
}).superRefine((form, context) => {
  const seen = (values: string[]) => values.filter(Boolean).some((value, index, all) => all.indexOf(value) !== index);
  if (seen(form.packages.map((bottle) => String(Number(bottle.volumeMl.replace(',', '.')) || '')))) {
    context.addIssue({ code: 'custom', path: ['packages'], message: 'duplicateVolume' });
  }
  if (seen(form.packages.map((bottle) => bottle.barcode))) context.addIssue({ code: 'custom', path: ['packages'], message: 'duplicateBarcode' });
  if (seen(form.otherBarcodes.map((entry) => entry.value))) {
    context.addIssue({ code: 'custom', path: ['otherBarcodes'], message: 'duplicateOtherBarcode' });
  }
});

export type PaintForm = z.infer<typeof paintSchema>;

const orNull = (text: string) => text.trim() || null;

/** The bottles to send: rows with nothing in them are dropped. */
export function toPackages(packages: PackageForm[]) {
  return packages
    .filter((bottle) => bottle.volumeMl.trim() || bottle.packageCode.trim() || bottle.barcode.trim())
    .map((bottle) => ({
      volumeMl: bottle.volumeMl.trim() ? Number(bottle.volumeMl.replace(',', '.')) : null,
      packageCode: orNull(bottle.packageCode),
      barcode: orNull(bottle.barcode),
    }));
}

/** The other barcodes to send: blank entries are dropped. */
export function toOtherBarcodes(otherBarcodes: OtherBarcodeForm[]): string[] {
  return otherBarcodes.map((entry) => entry.value.trim()).filter(Boolean);
}

/**
 * The body of POST /paints (and PUT /paints/{id}, which also takes isDiscontinued): blanks become null. Bottles and
 * other barcodes go only when `withPackages` is set: an edit that never loaded them must not wipe what is stored.
 */
export function toPaintRequest(form: PaintForm, withPackages = true) {
  return {
    ...(withPackages ? { packages: toPackages(form.packages), otherBarcodes: toOtherBarcodes(form.otherBarcodes) } : {}),
    brandId: form.brandId,
    name: form.name.trim(),
    nameEs: orNull(form.nameEs),
    hexCode: form.hexCode.trim() ? form.hexCode.trim().toUpperCase() : null,
    brandCode: orNull(form.brandCode),
    category: orNull(form.category),
    finish: orNull(form.finish),
    isDiscontinued: form.isDiscontinued,
  };
}
