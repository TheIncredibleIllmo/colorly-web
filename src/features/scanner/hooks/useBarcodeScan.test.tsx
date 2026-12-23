import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const read = vi.fn();
const createBarcodeReader = vi.fn();
vi.mock('../lib/barcodeReader', () => ({ createBarcodeReader: () => createBarcodeReader(), SCAN_INTERVAL_MS: 250 }));

import { useBarcodeScan } from './useBarcodeScan';

const videoRef = { current: Object.assign(document.createElement('video'), {}) };
Object.defineProperty(videoRef.current, 'readyState', { value: 4 });

describe('useBarcodeScan', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    read.mockReset();
    createBarcodeReader.mockReset().mockResolvedValue({ read });
  });
  afterEach(() => vi.useRealTimers());

  it('reads frames until a barcode shows up, then calls back once and stops', async () => {
    read.mockResolvedValueOnce(null).mockResolvedValueOnce('8429551709514').mockResolvedValue('8429551709521');
    const onCode = vi.fn();

    renderHook(() => useBarcodeScan(videoRef, true, onCode));
    await act(() => vi.advanceTimersByTimeAsync(2000));

    expect(onCode).toHaveBeenCalledTimes(1);
    expect(onCode).toHaveBeenCalledWith('8429551709514');
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('does not open the reader while the camera is not ready', async () => {
    renderHook(() => useBarcodeScan(videoRef, false, vi.fn()));
    await act(() => vi.advanceTimersByTimeAsync(1000));

    expect(createBarcodeReader).not.toHaveBeenCalled();
  });

  it('says it failed when the reader cannot start', async () => {
    createBarcodeReader.mockRejectedValue(new Error('no wasm'));

    const { result } = renderHook(() => useBarcodeScan(videoRef, true, vi.fn()));

    await waitFor(() => expect(result.current).toBe('failed'));
  });

  it('keeps going when one frame cannot be read', async () => {
    read.mockRejectedValueOnce(new Error('bad frame')).mockResolvedValue('8429551709514');
    const onCode = vi.fn();

    renderHook(() => useBarcodeScan(videoRef, true, onCode));
    await act(() => vi.advanceTimersByTimeAsync(2000));

    expect(onCode).toHaveBeenCalledWith('8429551709514');
  });

  it('stops reading when the screen goes away', async () => {
    read.mockResolvedValue(null);
    const { unmount } = renderHook(() => useBarcodeScan(videoRef, true, vi.fn()));
    await act(() => vi.advanceTimersByTimeAsync(600));
    unmount();
    const callsAtUnmount = read.mock.calls.length;
    await act(() => vi.advanceTimersByTimeAsync(2000));

    expect(read).toHaveBeenCalledTimes(callsAtUnmount);
  });

  it('in continuous mode, ignores a held barcode and counts it again only after a 1.5 s gap', async () => {
    let currentCode: string | null = '8429551709514';
    read.mockImplementation(async () => currentCode);
    const onCode = vi.fn();

    renderHook(() => useBarcodeScan(videoRef, true, onCode, { continuous: true }));
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(onCode).toHaveBeenCalledTimes(1);

    // Move pot away for 1.6 s, then bring it back.
    currentCode = null;
    await act(() => vi.advanceTimersByTimeAsync(1600));
    currentCode = '8429551709514';
    await act(() => vi.advanceTimersByTimeAsync(300));

    expect(onCode).toHaveBeenCalledTimes(2);
  });
});
