import { describe, expect, it } from 'vitest';
import { LABEL_BOX, labelCrop } from './labelCrop';

describe('labelCrop', () => {
  it('maps the guide box onto a frame with the same shape as the view', () => {
    const crop = labelCrop(1600, 1200);

    expect(crop.x).toBeCloseTo(1600 * (LABEL_BOX.left - LABEL_BOX.width * 0.06), -1);
    expect(crop.width).toBeGreaterThan(1600 * LABEL_BOX.width);
    expect(crop.width).toBeLessThan(1600);
  });

  it('allows for the sides the view cuts off from a wider frame', () => {
    const wide = labelCrop(1920, 1080); // 16:9 shown as 4:3: 240 px are cut from each side
    const same = labelCrop(1440, 1080);

    expect(wide.x - 240).toBe(same.x);
    expect(wide.width).toBe(same.width);
    expect(wide.y).toBe(same.y);
  });

  it('allows for the top and bottom the view cuts off from a taller frame', () => {
    const tall = labelCrop(1080, 1920); // shown as 4:3 (1080 x 810): 555 px are cut from the top
    const same = labelCrop(1080, 810);

    expect(tall.y - 555).toBe(same.y);
    expect(tall.height).toBe(same.height);
  });

  it('stays inside the frame', () => {
    for (const [w, h] of [[640, 480], [1920, 1080], [1080, 1920], [4032, 3024]]) {
      const crop = labelCrop(w, h);
      expect(crop.x).toBeGreaterThanOrEqual(0);
      expect(crop.y).toBeGreaterThanOrEqual(0);
      expect(crop.x + crop.width).toBeLessThanOrEqual(w);
      expect(crop.y + crop.height).toBeLessThanOrEqual(h);
    }
  });
});
