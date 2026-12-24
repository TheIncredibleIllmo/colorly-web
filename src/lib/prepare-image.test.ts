import { afterEach, describe, expect, it, vi } from 'vitest';
import { centeredSquare, fitWithin, LOGO_MAX_BYTES, prepareLogo, preparePhoto } from './prepare-image';

afterEach(() => vi.restoreAllMocks());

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

describe('preparePhoto', () => {
  it('redraws a large photo within 2048 px as JPEG 0.9 and closes the bitmap', async () => {
    const close = vi.fn();
    const drawImage = vi.fn();
    const toBlob = vi.fn((callback: BlobCallback) => callback(new Blob(['jpeg'], { type: 'image/jpeg' })));
    const fakeCanvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => ({ drawImage, fillRect: vi.fn() })),
      toBlob,
    } as unknown as HTMLCanvasElement;

    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 4096, height: 3072, close }));
    const originalCreate = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) =>
      tag === 'canvas' ? fakeCanvas : originalCreate(tag),
    );

    const input = new File([new Uint8Array(100)], 'IMG_001.HEIC', { type: 'image/jpeg' });
    const output = await preparePhoto(input);

    expect(fakeCanvas.width).toBe(2048);
    expect(fakeCanvas.height).toBe(1536);
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 2048, 1536);
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/jpeg', 0.9);
    expect(output.type).toBe('image/jpeg');
    expect(output.name).toBe('photo.jpg');
    expect(output).not.toBe(input);
    expect(close).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });

  it('still redraws a small PNG as JPEG so metadata is stripped', async () => {
    const close = vi.fn();
    const drawImage = vi.fn();
    const toBlob = vi.fn((callback: BlobCallback) => callback(new Blob(['jpeg'], { type: 'image/jpeg' })));
    const fakeCanvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => ({ drawImage, fillRect: vi.fn() })),
      toBlob,
    } as unknown as HTMLCanvasElement;

    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 800, height: 600, close }));
    const originalCreate = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) =>
      tag === 'canvas' ? fakeCanvas : originalCreate(tag),
    );

    const input = new File([new Uint8Array(50)], 'small.png', { type: 'image/png' });
    const output = await preparePhoto(input);

    expect(fakeCanvas.width).toBe(800);
    expect(fakeCanvas.height).toBe(600);
    expect(output.type).toBe('image/jpeg');
    expect(close).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });
});
