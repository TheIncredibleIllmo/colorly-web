import { describe, expect, it } from 'vitest';
import { createRapidScanGate } from './rapidScanGate';

describe('createRapidScanGate', () => {
  it('does not count the same barcode twice while the pot stays in front of the camera', () => {
    const gate = createRapidScanGate(1500);

    expect(gate.evaluate('8429551709514', 0)).toBe(true);
    expect(gate.evaluate('8429551709514', 250)).toBe(false);
    expect(gate.evaluate('8429551709514', 2000)).toBe(false);
  });

  it('counts the same barcode again only after seeing no barcode for at least 1.5 seconds', () => {
    const gate = createRapidScanGate(1500);

    expect(gate.evaluate('8429551709514', 0)).toBe(true);
    // Brief gap (< 1.5 s) resets when the barcode reappears.
    expect(gate.evaluate(null, 250)).toBe(false);
    expect(gate.evaluate('8429551709514', 1000)).toBe(false);

    // Full 1.5 s absence allows counting again.
    expect(gate.evaluate(null, 1250)).toBe(false);
    expect(gate.evaluate(null, 2500)).toBe(false);
    expect(gate.evaluate('8429551709514', 2750)).toBe(true);
  });

  it('counts a different barcode immediately, and the first one again after 1.5 s of seeing the other', () => {
    const gate = createRapidScanGate(1500);

    expect(gate.evaluate('11111111', 0)).toBe(true);
    expect(gate.evaluate('22222222', 250)).toBe(true);
    expect(gate.evaluate('11111111', 1000)).toBe(false);
    expect(gate.evaluate('22222222', 1250)).toBe(false);
    expect(gate.evaluate('11111111', 2750)).toBe(true);
  });
});
