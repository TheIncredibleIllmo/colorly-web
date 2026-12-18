import { z } from 'zod';

export const HEX_PATTERN = /^#[0-9A-Fa-f]{6}$/;
export const MAX_PAINT_NAME_LENGTH = 128;
export const MAX_PAINT_TEXT_LENGTH = 64;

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
});

export type PaintForm = z.infer<typeof paintSchema>;

const orNull = (text: string) => text.trim() || null;

/** The body of POST /paints (and PUT /paints/{id}, which also takes isDiscontinued): blanks become null. */
export function toPaintRequest(form: PaintForm) {
  return {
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
