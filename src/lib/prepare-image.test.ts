import { describe, expect, it } from 'vitest';
import { centeredSquare, fitWithin, LOGO_MAX_BYTES, prepareLogo } from './prepare-image';

describe('centeredSquare', () => {
  it('cuts the middle of a landscape picture', () => expect(centeredSquare(4000, 3000)).toEqual({ x: 500, y: 0, side: 3000 }));
  it('cuts the middle of a portrait picture', () => expect(centeredSquare(3000, 4000)).toEqual({ x: 0, y: 500, side: 3000 }));
  it('keeps a square as it is', () => expect(centeredSquare(800, 800)).toEqual({ x: 0, y: 0, side: 800 }));
});

describe('fitWithin', () => {
  it('shrinks the longer side to the maximum and keeps the shape', () => expect(fitWithin(4000, 2000, 1000)).toEqual({ width: 1000, height: 500 }));
  it('never makes a picture bigger', () => expect(fitWithin(300, 200, 1000)).toEqual({ width: 300, height: 200 }));
});

describe('prepareLogo', () => {
  it('sends a logo under the limit as it is', async () => {
    const file = new File([new Uint8Array(1000)], 'logo.png', { type: 'image/png' });

    expect(await prepareLogo(file)).toBe(file);
  });

  it('keeps a logo of exactly the limit as it is', async () => {
    const file = new File([new Uint8Array(LOGO_MAX_BYTES)], 'logo.png', { type: 'image/png' });

    expect(await prepareLogo(file)).toBe(file);
  });
});
