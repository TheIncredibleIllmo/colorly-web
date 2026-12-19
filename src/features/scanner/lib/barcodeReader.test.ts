import { describe, expect, it } from 'vitest';
import { pickBarcode } from './barcodeReader';

const found = (...values: string[]) => values.map((rawValue) => ({ rawValue }));

describe('pickBarcode', () => {
  it('takes an EAN-13', () => expect(pickBarcode(found('8429551709514'))).toBe('8429551709514'));
  it('takes an EAN-8 and a GTIN-14, the shortest and longest barcodes', () => {
    expect(pickBarcode(found('12345670'))).toBe('12345670');
    expect(pickBarcode(found('12345678901234'))).toBe('12345678901234');
  });
  it('refuses digits that are too few or too many', () => {
    expect(pickBarcode(found('1234567'))).toBeNull();
    expect(pickBarcode(found('123456789012345'))).toBeNull();
  });
  it('ignores anything that is not only digits, such as a link in a QR code', () => {
    expect(pickBarcode(found('https://example.com/70951', '84295517095A4'))).toBeNull();
  });
  it('skips what is not a barcode and takes the first that is', () => {
    expect(pickBarcode(found('hello', '8429551709514', '8429551709521'))).toBe('8429551709514');
  });
  it('finds nothing in an empty frame', () => expect(pickBarcode([])).toBeNull());
});
