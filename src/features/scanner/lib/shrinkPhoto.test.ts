import { describe, expect, it, vi } from 'vitest';
import { fitWithin, MAX_UPLOAD_BYTES, shrinkPhoto } from './shrinkPhoto';

describe('fitWithin', () => {
  it('shrinks the longer side to the limit and keeps the shape', () => {
    expect(fitWithin(4032, 3024, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3024, 4032, 1600)).toEqual({ width: 1200, height: 1600 });
  });

  it('never makes a small picture bigger', () => {
    expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 });
  });

  it('never goes below one pixel', () => {
    expect(fitWithin(100_000, 1, 1600)).toEqual({ width: 1600, height: 1 });
  });
});

describe('shrinkPhoto', () => {
  it('sends a small JPEG or PNG as it is', async () => {
    const small = new File([new Uint8Array(1000)], 'a.jpg', { type: 'image/jpeg' });
    expect(await shrinkPhoto(small)).toBe(small);
  });

  it('redraws a big photo as a small JPEG', async () => {
    const big = new File([new Uint8Array(MAX_UPLOAD_BYTES + 1)], 'IMG.heic', { type: 'image/heic' });
    const close = vi.fn();
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 4032, height: 3024, close }));
    const canvas = { width: 0, height: 0, getContext: () => ({ drawImage: vi.fn() }), toBlob: (done: (blob: Blob | null) => void) => done(new Blob([new Uint8Array(200_000)])) };
    vi.spyOn(document, 'createElement').mockReturnValueOnce(canvas as unknown as HTMLCanvasElement);

    const shrunk = await shrinkPhoto(big);

    expect(shrunk.type).toBe('image/jpeg');
    expect(shrunk.size).toBe(200_000);
    expect([canvas.width, canvas.height]).toEqual([1600, 1200]);
    expect(close).toHaveBeenCalled();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('gives up when no quality is small enough', async () => {
    const big = new File([new Uint8Array(MAX_UPLOAD_BYTES + 1)], 'IMG.jpg', { type: 'image/jpeg' });
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 100, height: 100, close: vi.fn() }));
    const canvas = { width: 0, height: 0, getContext: () => ({ drawImage: vi.fn() }), toBlob: (done: (blob: Blob | null) => void) => done(new Blob([new Uint8Array(MAX_UPLOAD_BYTES + 1)])) };
    vi.spyOn(document, 'createElement').mockReturnValueOnce(canvas as unknown as HTMLCanvasElement);

    await expect(shrinkPhoto(big)).rejects.toThrow('too big');
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });
});
