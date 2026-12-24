import { describe, expect, it } from 'vitest';
import {
  colorPickerValue,
  DEFAULT_PICKER_HEX,
  MAX_OTHER_BARCODES,
  type PaintForm,
  paintSchema,
  parsePaintConflict,
  toOtherBarcodes,
  toPackages,
  toPaintRequest,
} from './paintSchema';

const valid: PaintForm = {
  brandId: 1, name: 'Flesh', nameEs: '', hexCode: '#e0b49a', brandCode: '70.815', category: '', finish: 'Matte', isDiscontinued: false, packages: [], otherBarcodes: [],
};
const bottle = (over: Partial<PaintForm['packages'][number]> = {}) => ({ volumeMl: '17', packageCode: '', barcode: '8429551970156', ...over });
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
    expect(toPaintRequest(valid)).toEqual({
      packages: [], otherBarcodes: [], brandId: 1, name: 'Flesh', nameEs: null, hexCode: '#E0B49A', brandCode: '70.815', category: null, finish: 'Matte', isDiscontinued: false,
    });
  });
  it('sends no hex for a clear product', () => expect(toPaintRequest({ ...valid, hexCode: ' ' }).hexCode).toBeNull());
});

describe('bottles', () => {
  it('accepts bottles with a size, a code and a barcode, or with parts missing', () => {
    expect(errors({ packages: [bottle(), bottle({ volumeMl: '60', barcode: '' }), bottle({ volumeMl: '', barcode: '', packageCode: '73.602' })] })).toEqual([]);
  });
  it('refuses a size that is not above 0, up to 5000, with at most one decimal', () => {
    for (const volumeMl of ['0', '-5', '5001', 'abc', '17.55']) expect(errors({ packages: [bottle({ volumeMl })] })).toContain('volumeInvalid');
    expect(errors({ packages: [bottle({ volumeMl: '17,5' })] })).toEqual([]);
  });
  it('refuses a barcode that is not 6 to 14 digits', () => {
    for (const barcode of ['12345', 'ABCDEFGH', '123456789012345']) expect(errors({ packages: [bottle({ barcode })] })).toContain('barcodeInvalid');
  });
  it('refuses repeated sizes or barcodes, and more than 10 bottles', () => {
    expect(errors({ packages: [bottle(), bottle({ barcode: '8429551970163' })] })).toContain('duplicateVolume');
    expect(errors({ packages: [bottle(), bottle({ volumeMl: '60' })] })).toContain('duplicateBarcode');
    expect(errors({ packages: Array.from({ length: 11 }, (_, i) => bottle({ volumeMl: String(i + 1), barcode: String(i + 100000) })) })).toContain('tooManyBottles');
  });
  it('turns the rows into the API shape and drops empty ones', () => {
    expect(toPackages([bottle({ volumeMl: '17,5', barcode: ' 8429551970156 ' }), { volumeMl: '', packageCode: ' ', barcode: '' }, bottle({ volumeMl: '', packageCode: '73.602', barcode: '' })])).toEqual([
      { volumeMl: 17.5, packageCode: null, barcode: '8429551970156' },
      { volumeMl: null, packageCode: '73.602', barcode: null },
    ]);
  });
  it('leaves the bottles and other barcodes out when they were never loaded', () => {
    const request = toPaintRequest({ ...valid, packages: [bottle()], otherBarcodes: [{ value: '8429551970156' }] }, false);
    expect(request).not.toHaveProperty('packages');
    expect(request).not.toHaveProperty('otherBarcodes');
  });
});

describe('otherBarcodes', () => {
  it('accepts up to 20 valid barcodes and rejects invalid, duplicate or too many entries', () => {
    expect(errors({ otherBarcodes: [{ value: '8429551970156' }, { value: '8429551970163' }] })).toEqual([]);
    for (const bad of ['12345', 'ABCDEFGH', '123456789012345']) {
      expect(errors({ otherBarcodes: [{ value: bad }] })).toContain('barcodeInvalid');
    }
    expect(errors({ otherBarcodes: [{ value: '8429551970156' }, { value: '8429551970156' }] })).toContain('duplicateOtherBarcode');
    expect(errors({
      otherBarcodes: Array.from({ length: MAX_OTHER_BARCODES + 1 }, (_, i) => ({ value: String(100000 + i) })),
    })).toContain('tooManyOtherBarcodes');
  });

  it('trims values and drops blank rows in toOtherBarcodes', () => {
    expect(toOtherBarcodes([{ value: ' 8429551970156 ' }, { value: '  ' }, { value: '8429551970163' }])).toEqual([
      '8429551970156',
      '8429551970163',
    ]);
  });
});

describe('colorPickerValue', () => {
  it('returns lower-case hex for a valid 6-digit hex and falls back when blank or incomplete', () => {
    expect(colorPickerValue('#E0B49A')).toBe('#e0b49a');
    expect(colorPickerValue('')).toBe(DEFAULT_PICKER_HEX);
    expect(colorPickerValue('#123')).toBe(DEFAULT_PICKER_HEX);
  });
});

describe('parsePaintConflict', () => {
  const conflict = (detail?: string) => ({ response: { status: 409, data: detail === undefined ? {} : { detail } } });

  it('identifies barcode, brand code, name and unknown 409 conflicts from ProblemDetails detail', () => {
    expect(parsePaintConflict(conflict('Another paint already has a package with that barcode.'))).toBe('barcode');
    expect(parsePaintConflict(conflict('This brand already has a paint with that code.'))).toBe('brandCode');
    expect(parsePaintConflict(conflict('This brand already has a paint with that name.'))).toBe('name');
    expect(parsePaintConflict(conflict('Something else conflicted.'))).toBe('unknown');
    expect(parsePaintConflict(conflict())).toBe('unknown');
  });

  it('returns null for non-409 failures', () => {
    expect(parsePaintConflict({ response: { status: 500, data: { detail: 'barcode' } } })).toBeNull();
    expect(parsePaintConflict(new Error('network'))).toBeNull();
  });
});
