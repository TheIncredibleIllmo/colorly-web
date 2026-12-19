import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { useIdentifyPaint } from './useIdentifyPaint';

const shrink = vi.hoisted(() => vi.fn());
vi.mock('../lib/shrinkPhoto', () => ({ shrinkPhoto: shrink }));

const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>{children}</QueryClientProvider>;

describe('useIdentifyPaint', () => {
  it('sends the shrunken photo, not the big one a phone takes', async () => {
    const small = new File([new Uint8Array(10)], 'label.jpg', { type: 'image/jpeg' });
    shrink.mockResolvedValue(small);
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { recognizedText: [], candidates: [] } });
    const { result } = renderHook(() => useIdentifyPaint(), { wrapper });

    result.current.mutate(new File([new Uint8Array(5_000_000)], 'IMG_0001.heic', { type: 'image/heic' }));

    await waitFor(() => expect(post).toHaveBeenCalled());
    const form = post.mock.calls[0][1] as FormData;
    expect((form.get('image') as File).name).toBe('label.jpg');
  });

  it('fails without calling the API when the photo cannot be prepared', async () => {
    shrink.mockRejectedValue(new Error('unsupported'));
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: {} });
    const { result } = renderHook(() => useIdentifyPaint(), { wrapper });

    result.current.mutate(new File([new Uint8Array(5)], 'x.heic', { type: 'image/heic' }));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(post).not.toHaveBeenCalled();
  });
});
