import { describe, expect, it } from 'vitest';
import { type PaintForm, paintSchema, toPaintRequest } from './paintSchema';

const valid: PaintForm = { brandId: 1, name: 'Flesh', nameEs: '', hexCode: '#e0b49a', brandCode: '70.815', category: '', finish: 'Matte', isDiscontinued: false };
const errors = (over: Partial<PaintForm>) => {
  const result = paintSchema.safeParse({ ...valid, ...over });
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
};

describe('paintSchema', () => {
  it('accepts a paint, with or without a color', () => {
    expect(errors({})).toEqual([]);
    expect(errors({ hexCode: '' })).toEqual([]);
  });
  it('refuses a name that is blank or too long', () => {
    expect(errors({ name: '  ' })).toContain('nameRequired');
    expect(errors({ name: 'x'.repeat(129) })).toContain('tooLong');
  });
  it('refuses a hex that is not #RRGGBB', () => {
    for (const hex of ['E0B49A', '#E0B49', '#GGGGGG', '#E0B49A0']) expect(errors({ hexCode: hex })).toContain('hexInvalid');
  });
});

describe('toPaintRequest', () => {
  it('turns blanks into null and upper-cases the hex', () => {
    expect(toPaintRequest(valid)).toEqual({ brandId: 1, name: 'Flesh', nameEs: null, hexCode: '#E0B49A', brandCode: '70.815', category: null, finish: 'Matte', isDiscontinued: false });
  });
  it('sends no hex for a clear product', () => expect(toPaintRequest({ ...valid, hexCode: ' ' }).hexCode).toBeNull());
});
