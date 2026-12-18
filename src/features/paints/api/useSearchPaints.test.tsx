import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { NO_FILTERS } from '../lib/paintFilters';
import type { PaintListItem } from '../types';
import { useSearchPaints } from './useSearchPaints';

vi.mock('@/lib/api-client', () => ({ apiClient: { get: vi.fn() } }));
const get = vi.mocked(apiClient.get);

const paint = (id: number): PaintListItem => ({ id, brandId: 1, brand: 'Vallejo', name: `Paint ${id}`, isDiscontinued: false });

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('useSearchPaints', () => {
  beforeEach(() => {
    get.mockReset();
  });

  it('asks for 20 paints with the filters, then the next 20 until the total is reached', async () => {
    get.mockImplementation(async (_url, config) => {
      const skip = (config?.params as { skip: number }).skip;
      const count = skip === 0 ? 20 : 5;
      return { data: { items: Array.from({ length: count }, (_, i) => paint(skip + i)), total: 25 } };
    });
    const filters = { ...NO_FILTERS, brandId: 1, colorFamily: 'Blue' as const };

    const { result } = renderHook(() => useSearchPaints(filters), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(get).toHaveBeenCalledWith('/paints', expect.objectContaining({ params: { brandId: '1', colorFamily: 'Blue', skip: 0, take: 20 } }));
    expect(result.current.hasNextPage).toBe(true);

    await act(() => result.current.fetchNextPage());
    await waitFor(() => expect(result.current.data?.pages).toHaveLength(2));
    expect(get).toHaveBeenLastCalledWith('/paints', expect.objectContaining({ params: expect.objectContaining({ skip: 20 }) }));
    expect(result.current.hasNextPage).toBe(false);
  });
});
