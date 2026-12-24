import { describe, expect, it } from 'vitest';
import { shiftToFit } from './shiftToFit';

describe('shiftToFit', () => {
  it('leaves a box that fits where it is', () => expect(shiftToFit(20, 300, 390, 8)).toBe(0));
  it('slides a box that sticks out on the left back inside', () => expect(shiftToFit(-30, 258, 390, 8)).toBe(38));
  it('slides a box that sticks out on the right back inside', () => expect(shiftToFit(129, 417, 390, 8)).toBe(-35));
  it('keeps the left edge of a box wider than the screen visible', () => expect(shiftToFit(-10, 400, 390, 8)).toBe(18));
  it('allows a box exactly at the margins', () => expect(shiftToFit(8, 382, 390, 8)).toBe(0));
  it('supports asymmetric start and end margins for top and bottom safe-area insets', () => {
    expect(shiftToFit(20, 220, 852, 67, 42)).toBe(47);
    expect(shiftToFit(650, 830, 852, 67, 42)).toBe(-20);
  });
});
