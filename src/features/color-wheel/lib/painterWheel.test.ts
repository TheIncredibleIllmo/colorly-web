import { describe, expect, it } from 'vitest';
import { fromScreenHue, toScreenHue, wheelHex, wheelOfHex } from './painterWheel';

const turn = (hex: string, degrees: number) => {
  const place = wheelOfHex(hex)!;
  return wheelHex({ ...place, angle: place.angle + degrees });
};

describe('painterWheel', () => {
  // The same values are in colorly-api (tests/Colorly.Api.Tests/Core/PainterWheelTests.cs): both use the same wheel.
  it.each([
    ['#FF0000', '#00FF4C', '#FFFF00', '#0099FF'],
    ['#FFFF00', '#7300FF', '#0099FF', '#FF0000'],
    ['#0000FF', '#FFD500', '#FF5600', '#2AFF00'],
    ['#9A1115', '#119A38', '#9A9911', '#11659A'],
    ['#005ABE', '#BE7700', '#BE0D00', '#9CBE00'],
    ['#C8A078', '#78B3C8', '#78C886', '#9178C8'],
    ['#808080', '#808080', '#808080', '#808080'],
    ['#000000', '#000000', '#000000', '#000000'],
  ])('gives the opposite and the two thirds of %s', (hex, opposite, third, twoThirds) => {
    expect([turn(hex, 180), turn(hex, 120), turn(hex, 240)]).toEqual([opposite, third, twoThirds]);
  });

  it('gives the same color after a whole turn either way', () => {
    for (const hex of ['#9A1115', '#F3C46B', '#0D3B2E', '#7300FF']) {
      expect([turn(hex, 0), turn(hex, 360), turn(hex, -360)]).toEqual([hex, hex, hex]);
    }
  });

  it('takes every hue to the wheel and back', () => {
    for (let hue = 0; hue < 360; hue++) expect(toScreenHue(fromScreenHue(hue))).toBeCloseTo(hue, 6);
  });

  it('puts a grey in the center and refuses what is not a hex code', () => {
    expect(wheelOfHex('#808080')).toMatchObject({ angle: 0, saturation: 0 });
    expect(wheelOfHex('red')).toBeNull();
  });
});
