import { describe, expect, it } from 'vitest';
import { looksLikeBarcode } from './useLookupPaint';

describe('looksLikeBarcode', () => {
  it.each(['0036000291452', '8429551709514', '12345678', '12345678901234'])('%s is a barcode', (text) => expect(looksLikeBarcode(text)).toBe(true));
  it.each(['70.951', '21-03', '1234567', '123456789012345', 'E2E-12', '8429551709514x', ''])('%s is a brand code', (text) => expect(looksLikeBarcode(text)).toBe(false));
});
