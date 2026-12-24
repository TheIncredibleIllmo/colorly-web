import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { MIX_DEBOUNCE_MS } from '../constants';
import { type MixPart, type MixResult, useMixPaints } from './useMixPaints';

const result = (hexCode: string): MixResult => ({
  hexCode,
  closest: [
    {
      paintId: 10,
      brand: 'Citadel',
      category: 'Base',
      name: 'Bugman Glow',
      hexCode,
      isDiscontinued: false,
      deltaE: 1.5,
      confidence: 95,
      matchQuality: 'Excellent',
      inExistences: true,
      isFavorite: false,
    },
  ],
});

const makeWrapper = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
};

describe('useMixPaints', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('waits until 2 paints are chosen, debounces updates, and keeps previous result while a new mix loads', async () => {
    vi.useFakeTimers();
    let resolveSecond!: (value: { data: MixResult }) => void;
    const post = vi.spyOn(apiClient, 'post')
      .mockResolvedValueOnce({ data: result('#884422') })
      .mockImplementationOnce(() => new Promise((resolve) => { resolveSecond = resolve; }));

    const wrapper = makeWrapper();
    const { result: hook, rerender } = renderHook(
      ({ paints }: { paints: MixPart[] }) => useMixPaints(paints),
      { initialProps: { paints: [{ paintId: 1, parts: 1 }] }, wrapper },
    );

    await act(async () => { await vi.advanceTimersByTimeAsync(MIX_DEBOUNCE_MS + 50); });
    expect(post).not.toHaveBeenCalled();

    // Two paints: posts once after debounce.
    rerender({ paints: [{ paintId: 1, parts: 1 }, { paintId: 2, parts: 1 }] });
    expect(post).not.toHaveBeenCalled();
    await act(async () => { await vi.advanceTimersByTimeAsync(MIX_DEBOUNCE_MS); });
    await act(async () => { await vi.advanceTimersByTimeAsync(1); });

    expect(post).toHaveBeenCalledWith(
      '/paints/mix',
      { paints: [{ paintId: 1, parts: 1 }, { paintId: 2, parts: 1 }] },
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(hook.current.data?.hexCode).toBe('#884422');
    expect(hook.current.isPlaceholderData).toBe(false);

    // Changing parts keeps the previous result on screen (placeholderData) until the second call resolves.
    rerender({ paints: [{ paintId: 1, parts: 3 }, { paintId: 2, parts: 1 }] });
    await act(async () => { await vi.advanceTimersByTimeAsync(MIX_DEBOUNCE_MS); });
    await act(async () => { await vi.advanceTimersByTimeAsync(1); });

    expect(post).toHaveBeenCalledTimes(2);
    expect(hook.current.data?.hexCode).toBe('#884422');
    expect(hook.current.isPlaceholderData).toBe(true);

    await act(async () => {
      resolveSecond({ data: result('#AA3311') });
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(hook.current.data?.hexCode).toBe('#AA3311');
    expect(hook.current.isPlaceholderData).toBe(false);
  });
});
