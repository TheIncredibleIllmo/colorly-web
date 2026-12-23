import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { MATCH_COLOR_QUERY_KEY, useMatchColor } from './useMatchColor';

vi.mock('@/lib/api-client', () => ({ apiClient: { post: vi.fn() } }));
const post = vi.mocked(apiClient.post);

describe('useMatchColor', () => {
  beforeEach(() => post.mockReset());

  it('refreshes the matched paints when the match-color query key is invalidated after a toggle', async () => {
    post
      .mockResolvedValueOnce({ data: [{ paintId: 1, name: 'Red', brand: 'Citadel', hexCode: '#FF0000', isDiscontinued: false, deltaE: 1, confidence: 95, matchQuality: 'Excellent', inExistences: false, isFavorite: false }] })
      .mockResolvedValueOnce({ data: [{ paintId: 1, name: 'Red', brand: 'Citadel', hexCode: '#FF0000', isDiscontinued: false, deltaE: 1, confidence: 95, matchQuality: 'Excellent', inExistences: true, isFavorite: true }] });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useMatchColor(), { wrapper });

    await act(async () => { result.current.mutate({ r: 200, g: 20, b: 20 }); });
    await waitFor(() => expect(result.current.data?.[0]?.inExistences).toBe(false));
    expect(post).toHaveBeenCalledTimes(1);

    await act(async () => { await client.invalidateQueries({ queryKey: MATCH_COLOR_QUERY_KEY }); });
    await waitFor(() => expect(result.current.data?.[0]?.inExistences).toBe(true));
    expect(result.current.data?.[0]?.isFavorite).toBe(true);
    expect(post).toHaveBeenCalledTimes(2);
  });
});
