import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { NO_FILTERS } from '../lib/paintFilters';
import { usePaintCollection } from './usePaintCollection';

vi.mock('@/lib/api-client', () => ({ apiClient: { get: vi.fn() } }));
const get = vi.mocked(apiClient.get);

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('usePaintCollection', () => {
  beforeEach(() => {
    get.mockReset().mockResolvedValue({ data: { items: [], total: 0 } });
  });

  it('sends finish and owned to Favorites, while omitting favorite', async () => {
    const filters = { ...NO_FILTERS, finish: 'Matte' as const, owned: false, favorite: true };
    const { result } = renderHook(() => usePaintCollection('favorites', filters), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(get).toHaveBeenCalledWith(
      '/users/me/favorite-paints',
      expect.objectContaining({ params: { finish: 'Matte', owned: 'false', skip: 0, take: 20 } }),
    );
  });

  it('sends finish and favorite to Existences, while omitting owned', async () => {
    const filters = { ...NO_FILTERS, finish: 'Gloss' as const, owned: true, favorite: true };
    const { result } = renderHook(() => usePaintCollection('existences', filters), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(get).toHaveBeenCalledWith(
      '/users/me/inventory',
      expect.objectContaining({ params: { finish: 'Gloss', favorite: 'true', skip: 0, take: 20 } }),
    );
  });
});
