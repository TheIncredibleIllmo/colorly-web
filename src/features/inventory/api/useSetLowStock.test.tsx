import { type InfiniteData, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CollectionPage } from '@/features/paints/api/usePaintCollection';
import { apiClient } from '@/lib/api-client';
import { useSetLowStock } from './useSetLowStock';

vi.mock('@/lib/api-client', () => ({ apiClient: { put: vi.fn() } }));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const put = vi.mocked(apiClient.put);
const KEY = ['inventory', { sort: 'default' }];

function setup(isLow = false) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity, staleTime: Infinity } } });
  const page: InfiniteData<CollectionPage> = {
    pages: [{
      total: 1,
      items: [{
        id: 7, name: 'Red', brand: 'Citadel', isDiscontinued: false, isFavorite: false, inExistences: true, quantity: 1, isLow,
      }],
    }],
    pageParams: [0],
  };
  client.setQueryData(KEY, page);
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const lowOf = () => client.getQueryData<InfiniteData<CollectionPage>>(KEY)?.pages[0].items[0].isLow;
  return { client, wrapper, lowOf };
}

describe('useSetLowStock', () => {
  beforeEach(() => {
    put.mockReset().mockResolvedValue({});
    vi.mocked(toast.success).mockReset();
    vi.mocked(toast.error).mockReset();
  });

  it('optimistically marks running low, sends PUT .../low?isLow=true, toasts and refreshes shopping list', async () => {
    const { client, wrapper, lowOf } = setup(false);
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const { result } = renderHook(() => useSetLowStock(), { wrapper });

    await act(async () => { result.current.mutate({ paintId: 7, isLow: true }); });

    await waitFor(() => expect(put).toHaveBeenCalledWith('/users/me/inventory/7/low', null, { params: { isLow: true } }));
    expect(lowOf()).toBe(true);
    expect(toast.success).toHaveBeenCalledWith('markedLowToast');
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['shopping-list'] });
  });

  it('clears running low without showing the added-to-shopping-list toast', async () => {
    const { wrapper, lowOf } = setup(true);
    const { result } = renderHook(() => useSetLowStock(), { wrapper });

    await act(async () => { result.current.mutate({ paintId: 7, isLow: false }); });

    await waitFor(() => expect(put).toHaveBeenCalledWith('/users/me/inventory/7/low', null, { params: { isLow: false } }));
    expect(lowOf()).toBe(false);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('rolls back and shows an error toast if the API fails', async () => {
    put.mockRejectedValue(new Error('fail'));
    const { wrapper, lowOf } = setup(false);
    const { result } = renderHook(() => useSetLowStock(), { wrapper });

    await act(async () => { result.current.mutate({ paintId: 7, isLow: true }); });

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('lowError'));
    expect(lowOf()).toBe(false);
  });
});
