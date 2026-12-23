import { RAPID_SCAN_COOLDOWN_MS } from '../constants';

/**
 * Prevents the same barcode from counting twice while a pot stays in front of the camera.
 * A barcode can count again only after the camera has seen no barcode, or a different barcode,
 * continuously for at least `cooldownMs` (default 1.5 s).
 */
export function createRapidScanGate(cooldownMs = RAPID_SCAN_COOLDOWN_MS) {
  // Maps each active barcode to the timestamp when it first disappeared, or null while still visible.
  const absentSince = new Map<string, number | null>();

  return {
    evaluate(code: string | null, now: number): boolean {
      for (const [tracked, since] of absentSince) {
        if (tracked === code) {
          if (since !== null && now - since >= cooldownMs) absentSince.delete(tracked);
          else absentSince.set(tracked, null);
        } else if (since === null) {
          absentSince.set(tracked, now);
        } else if (now - since >= cooldownMs) {
          absentSince.delete(tracked);
        }
      }

      if (code === null || absentSince.has(code)) return false;
      absentSince.set(code, null);
      return true;
    },
  };
}
