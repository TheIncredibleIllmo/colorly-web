import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useBlobUrl } from './useBlobUrl';

describe('useBlobUrl', () => {
  afterEach(() => vi.restoreAllMocks());

  it('creates an independent object URL per component and revokes only its own on unmount', () => {
    let counter = 0;
    const createUrl = vi.spyOn(URL, 'createObjectURL').mockImplementation(() => `blob:item-${++counter}`);
    const revokeUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    const sharedBlob = new Blob(['webp'], { type: 'image/webp' });
    const first = renderHook(({ blob }) => useBlobUrl(blob), { initialProps: { blob: sharedBlob as Blob | undefined } });
    const second = renderHook(({ blob }) => useBlobUrl(blob), { initialProps: { blob: sharedBlob as Blob | undefined } });

    expect(createUrl).toHaveBeenCalledTimes(2);
    expect(first.result.current).toBe('blob:item-1');
    expect(second.result.current).toBe('blob:item-2');

    first.unmount();
    expect(revokeUrl).toHaveBeenCalledTimes(1);
    expect(revokeUrl).toHaveBeenCalledWith('blob:item-1');
    expect(second.result.current).toBe('blob:item-2');

    second.unmount();
    expect(revokeUrl).toHaveBeenCalledWith('blob:item-2');
  });

  it('returns null when blob is undefined', () => {
    const createUrl = vi.spyOn(URL, 'createObjectURL');
    const { result } = renderHook(() => useBlobUrl(undefined));

    expect(result.current).toBeNull();
    expect(createUrl).not.toHaveBeenCalled();
  });
});
