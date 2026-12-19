import { BARCODE_MAX_DIGITS, BARCODE_MIN_DIGITS } from '@/features/camera-match/constants';

/** The retail barcodes on a paint pot. Reading fewer formats is faster and ignores the QR codes on the label. */
export const BARCODE_FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e'] as const;

/** How often a camera frame is read, in ms. Faster costs battery and finds nothing more: the pot moves slower than that. */
export const SCAN_INTERVAL_MS = 250;

const BARCODE = new RegExp(`^\\d{${BARCODE_MIN_DIGITS},${BARCODE_MAX_DIGITS}}$`);

/** The first thing the reader found that looks like a barcode (8 to 14 digits), or null. */
export function pickBarcode(found: ReadonlyArray<{ rawValue: string }>): string | null {
  return found.find((barcode) => BARCODE.test(barcode.rawValue))?.rawValue ?? null;
}

export interface BarcodeReader {
  /** The barcode in the frame, or null when there is none (yet). */
  read(video: HTMLVideoElement): Promise<string | null>;
}

/**
 * The browser's own reader where it has one (Chrome on Android); otherwise the `barcode-detector` package, which reads
 * with a small WebAssembly decoder (Safari on iPhone has no reader). The decoder file is served by this site, never
 * by a CDN: the Content Security Policy does not allow other hosts, and no visitor's address should reach one.
 * Loaded on demand, so the Match screen costs nothing until the scanner opens.
 */
export async function createBarcodeReader(): Promise<BarcodeReader> {
  const { BarcodeDetector, setZXingModuleOverrides } = await import('barcode-detector/ponyfill');
  const native = (globalThis as { BarcodeDetector?: typeof BarcodeDetector }).BarcodeDetector;
  const formats = [...BARCODE_FORMATS];

  let detector: InstanceType<typeof BarcodeDetector>;
  if (native && (await native.getSupportedFormats?.())?.includes('ean_13')) {
    detector = new native({ formats });
  } else {
    const wasmUrl = new URL('../../../../node_modules/zxing-wasm/dist/reader/zxing_reader.wasm', import.meta.url).href;
    setZXingModuleOverrides({ locateFile: (path, prefix) => (path.endsWith('.wasm') ? wasmUrl : prefix + path) });
    detector = new BarcodeDetector({ formats });
  }
  return { read: async (video) => pickBarcode(await detector.detect(video)) };
}
