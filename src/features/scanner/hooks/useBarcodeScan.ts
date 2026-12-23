import { type RefObject, useEffect, useRef, useState } from 'react';
import { createBarcodeReader, SCAN_INTERVAL_MS } from '../lib/barcodeReader';
import { createRapidScanGate } from '../lib/rapidScanGate';

export type BarcodeScanStatus = 'loading' | 'scanning' | 'failed';

/**
 * Reads the camera picture in `videoRef` until a barcode shows up, then calls `onCode` once and stops.
 * With `continuous: true` (rapid scan), keeps scanning and only emits the same barcode again after the camera
 * has seen no barcode, or another barcode, for the cooldown period.
 */
export function useBarcodeScan(
  videoRef: RefObject<HTMLVideoElement | null>,
  enabled: boolean,
  onCode: (code: string) => void,
  options?: { continuous?: boolean },
) {
  const continuous = options?.continuous ?? false;
  const [status, setStatus] = useState<BarcodeScanStatus>('loading');
  const onCodeRef = useRef(onCode);
  useEffect(() => { onCodeRef.current = onCode; });

  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const gate = continuous ? createRapidScanGate() : undefined;

    const run = async () => {
      let reader;
      try {
        reader = await createBarcodeReader();
      } catch {
        if (!stopped) setStatus('failed');
        return;
      }
      if (stopped) return;
      setStatus('scanning');

      const tick = async () => {
        const video = videoRef.current;
        if (video && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
          try {
            const code = await reader.read(video);
            if (!stopped) {
              if (gate) {
                if (code && gate.evaluate(code, Date.now())) onCodeRef.current(code);
                else if (!code) gate.evaluate(null, Date.now());
              } else if (code) {
                stopped = true;
                onCodeRef.current(code);
                return;
              }
            }
          } catch {
            // A frame that cannot be read is skipped; the next one may be fine.
          }
        }
        if (!stopped) timer = setTimeout(tick, SCAN_INTERVAL_MS);
      };
      void tick();
    };
    void run();

    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [enabled, videoRef, continuous]);

  return status;
}
