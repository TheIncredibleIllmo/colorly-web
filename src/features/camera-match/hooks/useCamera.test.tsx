import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CAMERA_GRACE_MS, closeCameraNow, useCamera } from './useCamera';

const track = () => ({ stop: vi.fn() });
let getUserMedia: ReturnType<typeof vi.fn>;
let tracks: ReturnType<typeof track>[];

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  tracks = [];
  getUserMedia = vi.fn(async () => {
    const t = track();
    tracks.push(t);
    return { getTracks: () => [t] } as unknown as MediaStream;
  });
  Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true });
});
afterEach(() => {
  closeCameraNow();
  vi.useRealTimers();
});

describe('useCamera', () => {
  it('asks for the camera on a tap when it does not start by itself, so a refreshed page does not prompt', async () => {
    const view = renderHook(() => useCamera({ autoStart: false }));
    await act(async () => { await Promise.resolve(); });
    expect(view.result.current.status).toBe('idle');
    expect(getUserMedia).not.toHaveBeenCalled();

    act(() => view.result.current.start());
    await waitFor(() => expect(view.result.current.status).toBe('ready'));
    expect(getUserMedia).toHaveBeenCalledTimes(1);
  });

  it('opens the camera once for screens that follow each other, and closes it after the grace period', async () => {
    const first = renderHook(() => useCamera());
    await waitFor(() => expect(first.result.current.status).toBe('ready'));
    first.unmount();

    const second = renderHook(() => useCamera()); // the person switched tab: no second prompt
    await waitFor(() => expect(second.result.current.status).toBe('ready'));
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(tracks[0].stop).not.toHaveBeenCalled();

    second.unmount();
    await act(async () => { vi.advanceTimersByTime(CAMERA_GRACE_MS + 10); });
    expect(tracks[0].stop).toHaveBeenCalled();
  });

  it('closes the camera at once when the page is hidden', async () => {
    const view = renderHook(() => useCamera());
    await waitFor(() => expect(view.result.current.status).toBe('ready'));

    act(() => { window.dispatchEvent(new Event('pagehide')); });

    await waitFor(() => expect(tracks[0].stop).toHaveBeenCalled());
  });

  it('asks again after the camera was refused when the person presses retry', async () => {
    getUserMedia.mockRejectedValueOnce(new DOMException('no', 'NotAllowedError'));
    const view = renderHook(() => useCamera());
    await waitFor(() => expect(view.result.current.status).toBe('denied'));

    act(() => view.result.current.retry());

    await waitFor(() => expect(view.result.current.status).toBe('ready'));
    expect(getUserMedia).toHaveBeenCalledTimes(2);
  });

  it('says unavailable when the browser has no camera API', async () => {
    Object.defineProperty(navigator, 'mediaDevices', { value: undefined, configurable: true });
    const view = renderHook(() => useCamera());

    await waitFor(() => expect(view.result.current.status).toBe('unavailable'));
  });
});
