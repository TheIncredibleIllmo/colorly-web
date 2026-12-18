import { useMutation } from '@tanstack/react-query';
import { BARCODE_MAX_DIGITS, BARCODE_MIN_DIGITS } from '@/features/camera-match/constants';
import { apiClient, type Schemas } from '@/lib/api-client';

export type ScanResult = Schemas['PaintScanResultDto'];

const isBarcode = (text: string) => new RegExp(`^\\d{${BARCODE_MIN_DIGITS},${BARCODE_MAX_DIGITS}}$`).test(text);

/** Whether typed text is a barcode (8 to 14 digits). Any other code is a brand code, which is only unique within its brand. */
export const looksLikeBarcode = isBarcode;

/** GET /paints/lookup: a barcode alone finds the paint; a brand code needs the brand. */
export function useLookupPaint() {
  return useMutation({
    mutationFn: async ({ text, brandId }: { text: string; brandId?: number }) => {
      const code = text.trim();
      const params = isBarcode(code) ? { barcode: code } : { code, brandId };
      return (await apiClient.get<ScanResult[]>('/paints/lookup', { params })).data;
    },
  });
}
