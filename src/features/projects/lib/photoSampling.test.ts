import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';
import {
  clientToPhotoPoint,
  fitContainRect,
  isAcceptedPhotoType,
  isDarkHex,
  magnifierPosition,
  magnifierSourceRect,
  moveNormalizedPoint,
  normalizedPhotoToContainer,
  photoColorsToInputs,
  photoUploadErrorKey,
  sampleAverageColor,
} from './photoSampling';

describe('fitContainRect', () => {
  it('letterboxes a wide photo vertically inside a square container', () => {
    expect(fitContainRect(400, 400, 1600, 800)).toEqual({ left: 0, top: 100, width: 400, height: 200 });
  });

  it('pillarboxes a tall photo horizontally inside a wide container', () => {
    expect(fitContainRect(600, 400, 800, 1600)).toEqual({ left: 200, top: 0, width: 200, height: 400 });
  });

  it('returns an empty rect when any dimension is non-positive', () => {
    expect(fitContainRect(0, 400, 800, 600)).toEqual({ left: 0, top: 0, width: 0, height: 0 });
  });
});

describe('clientToPhotoPoint and normalizedPhotoToContainer', () => {
  const container = { left: 20, top: 40, width: 400, height: 400 };

  it('maps a tap inside a letterboxed photo to 0..1 coordinates and back', () => {
    // 1600x800 inside 400x400 fits at top=100, height=200 (client y: 140..340)
    const point = clientToPhotoPoint(220, 240, container, 1600, 800);
    expect(point).toEqual({ x: 0.5, y: 0.5 });

    const back = normalizedPhotoToContainer(point!, 400, 400, 1600, 800);
    expect(back).toEqual({ x: 200, y: 200 });
  });

  it('ignores taps in the letterbox area when clamp is false, and clamps while dragging', () => {
    expect(clientToPhotoPoint(220, 60, container, 1600, 800)).toBeNull();
    expect(clientToPhotoPoint(220, 60, container, 1600, 800, { clamp: true })).toEqual({ x: 0.5, y: 0 });
    expect(clientToPhotoPoint(500, 500, container, 1600, 800, { clamp: true })).toEqual({ x: 1, y: 1 });
  });
});

describe('moveNormalizedPoint', () => {
  it('moves and clamps coordinates to 0..1', () => {
    expect(moveNormalizedPoint({ x: 0.5, y: 0.5 }, 0.05, -0.01)).toEqual({ x: 0.55, y: 0.49 });
    expect(moveNormalizedPoint({ x: 0.02, y: 0.99 }, -0.05, 0.05)).toEqual({ x: 0, y: 1 });
  });
});

describe('sampleAverageColor', () => {
  it('averages a 7x7 square centered on the point', () => {
    const width = 10;
    const height = 10;
    const pixels = new Uint8ClampedArray(width * height * 4);
    // Fill everything with (100, 150, 200) except the center pixel (5, 5) which is (149, 150, 200).
    for (let i = 0; i < width * height; i++) {
      pixels[i * 4] = 100;
      pixels[i * 4 + 1] = 150;
      pixels[i * 4 + 2] = 200;
      pixels[i * 4 + 3] = 255;
    }
    const centerIndex = (5 * width + 5) * 4;
    pixels[centerIndex] = 149; // +49 spread over 49 pixels = +1 on average

    const sampled = sampleAverageColor(pixels, width, height, 5 / 9, 5 / 9, 7);
    expect(sampled).toEqual({ r: 101, g: 150, b: 200 });
  });

  it('clamps cleanly at the top-left corner without reading out of bounds', () => {
    const width = 5;
    const height = 5;
    const pixels = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < width * height; i++) {
      pixels[i * 4] = 40;
      pixels[i * 4 + 1] = 80;
      pixels[i * 4 + 2] = 120;
      pixels[i * 4 + 3] = 255;
    }

    expect(sampleAverageColor(pixels, width, height, 0, 0, 7)).toEqual({ r: 40, g: 80, b: 120 });
  });
});

describe('magnifierPosition', () => {
  it('places the magnifier above the pointer when there is room', () => {
    const pos = magnifierPosition(200, 250, 400, 400, 112, 32, 8);
    expect(pos).toEqual({ left: 144, top: 106, placement: 'above' });
  });

  it('flips below the pointer near the top edge so it stays visible', () => {
    const pos = magnifierPosition(200, 60, 400, 400, 112, 32, 8);
    expect(pos).toEqual({ left: 144, top: 92, placement: 'below' });
  });

  it('clamps horizontally near the left and right edges', () => {
    expect(magnifierPosition(10, 250, 360, 400, 112, 32, 8).left).toBe(8);
    expect(magnifierPosition(355, 250, 360, 400, 112, 32, 8).left).toBe(240);
  });
});

describe('magnifierSourceRect', () => {
  it('computes a 6x zoomed source region centered on the sampled pixel', () => {
    const rect = magnifierSourceRect(1200, 800, { x: 0.5, y: 0.25 }, 600, 120, 6);
    // naturalPerCss = 2; 120 / 6 * 2 = 40 natural px wide/tall
    expect(rect).toEqual({ left: 580, top: 180, width: 40, height: 40 });
  });
});

describe('isDarkHex, isAcceptedPhotoType, photoColorsToInputs, photoUploadErrorKey', () => {
  it('distinguishes dark and light hex colors for pin contrast', () => {
    expect(isDarkHex('#111111')).toBe(true);
    expect(isDarkHex('#FAFAFA')).toBe(false);
  });

  it('accepts only JPEG, PNG and WebP', () => {
    expect(isAcceptedPhotoType('image/jpeg')).toBe(true);
    expect(isAcceptedPhotoType('image/png')).toBe(true);
    expect(isAcceptedPhotoType('image/webp')).toBe(true);
    expect(isAcceptedPhotoType('image/gif')).toBe(false);
    expect(isAcceptedPhotoType('application/pdf')).toBe(false);
  });

  it('maps saved colors to PUT payload inputs', () => {
    expect(
      photoColorsToInputs([
        { x: 0.2, y: 0.4, hexCode: '#AA1122', paint: { paintId: 5, name: 'Red', inExistences: true } },
        { x: 0.8, y: 0.9, hexCode: '#112233', paint: null },
      ]),
    ).toEqual([
      { x: 0.2, y: 0.4, hexCode: '#AA1122', paintId: 5 },
      { x: 0.8, y: 0.9, hexCode: '#112233', paintId: null },
    ]);
  });

  it('maps HTTP statuses and offline failures to plain error keys', () => {
    const makeAxios = (status?: number) =>
      new AxiosError(
        'err',
        undefined,
        undefined,
        undefined,
        status ? { status, statusText: '', headers: {}, config: { headers: new AxiosHeaders() }, data: {} } : undefined,
      );

    expect(photoUploadErrorKey(new Error('offline'), false)).toBe('noConnection');
    expect(photoUploadErrorKey(makeAxios())).toBe('noConnection');
    expect(photoUploadErrorKey(makeAxios(409))).toBe('tooManyPhotos');
    expect(photoUploadErrorKey(makeAxios(413))).toBe('tooBig');
    expect(photoUploadErrorKey(makeAxios(429))).toBe('tooOften');
    expect(photoUploadErrorKey(makeAxios(503))).toBe('unavailable');
    expect(photoUploadErrorKey(makeAxios(400))).toBe('notAPhoto');
    expect(photoUploadErrorKey(makeAxios(500))).toBe('uploadFailed');
  });
});
