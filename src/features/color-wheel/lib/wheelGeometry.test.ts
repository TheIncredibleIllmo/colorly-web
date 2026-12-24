import { describe, expect, it } from 'vitest';
import {
  colorWheelUrl,
  parseHarmonyParam,
  pointerToWheel,
  uniquePaintIds,
  WHEEL_CONIC_GRADIENT,
  wheelPoint,
} from './wheelGeometry';

describe('wheelGeometry', () => {
  it('builds a 24-segment conic gradient starting at 0deg on the painter wheel', () => {
    expect(WHEEL_CONIC_GRADIENT).toMatch(/^conic-gradient\(from 0deg, hsl\(0 100% 50%\) 0deg,/);
    expect(WHEEL_CONIC_GRADIENT).toContain('hsl(360 100% 50%) 360deg)');
  });

  it('maps wheel angles clockwise from the top', () => {
    const close = (point: { x: number; y: number }, x: number, y: number) => {
      expect(point.x).toBeCloseTo(x, 6);
      expect(point.y).toBeCloseTo(y, 6);
    };
    close(wheelPoint(0, 1), 50, 0);
    close(wheelPoint(90, 1), 100, 50);
    close(wheelPoint(180, 1), 50, 100);
    close(wheelPoint(270, 1), 0, 50);
    close(wheelPoint(45, 0), 50, 50);
  });

  it('converts pointer coordinates to wheel angle and clamped saturation', () => {
    const rect = { left: 100, top: 200, width: 200, height: 200 };
    expect(pointerToWheel(200, 200, rect)).toEqual({ angle: 0, saturation: 1 });
    expect(pointerToWheel(300, 300, rect)).toEqual({ angle: 90, saturation: 1 });
    expect(pointerToWheel(200, 400, rect)).toEqual({ angle: 180, saturation: 1 });
    expect(pointerToWheel(100, 300, rect)).toEqual({ angle: 270, saturation: 1 });
    expect(pointerToWheel(200, 300, rect)).toEqual({ angle: 0, saturation: 0 });
    // Outside the circle clamps saturation to 1.
    expect(pointerToWheel(200, 50, rect)).toEqual({ angle: 0, saturation: 1 });
    expect(pointerToWheel(0, 0, { left: 0, top: 0, width: 0, height: 0 })).toEqual({ angle: 0, saturation: 0 });
  });

  it('parses valid harmony query params and falls back to complementary', () => {
    expect(parseHarmonyParam('triadic')).toBe('triadic');
    expect(parseHarmonyParam('shades')).toBe('shades');
    expect(parseHarmonyParam('unknown')).toBe('complementary');
    expect(parseHarmonyParam(null)).toBe('complementary');
  });

  it('builds a clean wheel URL and deduplicates chosen paint IDs in order', () => {
    expect(colorWheelUrl('#9a1115', 'splitComplementary')).toBe('/match/wheel?hex=9A1115&harmony=splitComplementary');
    expect(uniquePaintIds([5, undefined, 2, 5, 9, 2])).toEqual([5, 2, 9]);
  });
});
