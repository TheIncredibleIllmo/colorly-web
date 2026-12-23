import { type InfiniteData, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { usePaintToggles } from './usePaintToggles';

vi.mock('@/lib/api-client', () => ({ apiClient: { put: vi.fn(), delete: vi.fn() } }));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));
const put = vi.mocked(apiClient.put);
const del = vi.mocked(apiClient.delete);

type Row = { id: number; isFavorite: boolean; inExistences: boolean };
const row = (id: number, flags: Partial<Row> = {}): Row => ({ id, isFavorite: false, inExistences: false, ...flags });
const pages = (...items: Row[]): InfiniteData<{ items: Row[]; total: number }> => ({ pages: [{ items, total: items.length }], pageParams: [0] });

const EXPLORE = ['paints', 'list', { sort: 'default' }];
const FAVORITES = ['favorites', { sort: 'default' }];
const EXISTENCES = ['inventory', { sort: 'default' }];

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity, staleTime: Infinity } } });
  client.setQueryData(EXPLORE, pages(row(5), row(6)));
  client.setQueryData(FAVORITES, pages(row(5, { isFavorite: true }), row(7, { isFavorite: true })));
  client.setQueryData(EXISTENCES, pages(row(7, { inExistences: true })));
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const flags = (key: unknown[], id: number) => client.getQueryData<InfiniteData<{ items: Row[] }>>(key)?.pages[0].items.find((item) => item.id === id);
  return { client, wrapper, flags };
}

describe('usePaintToggles', () => {
  beforeEach(() => {
    put.mockReset().mockResolvedValue({});
    del.mockReset().mockResolvedValue({});
    vi.mocked(toast.error).mockReset();
  });

  it('flips the box of a favorite at once, in Favorites and in Explore, and sends the call', async () => {
    const { wrapper, flags } = setup();
    const { result } = renderHook(() => usePaintToggles(), { wrapper });

    await act(async () => { result.current.existence.mutate({ paintId: 5, value: true }); });

    await waitFor(() => expect(put).toHaveBeenCalledWith('/users/me/inventory/5'));
    expect(flags(FAVORITES, 5)?.inExistences).toBe(true);
    expect(flags(EXPLORE, 5)?.inExistences).toBe(true);
    expect(flags(FAVORITES, 7)?.inExistences).toBe(false); // other paints are left alone
  });

  it('flips the heart of a paint in Existences, and removes the call with DELETE', async () => {
    const { wrapper, flags } = setup();
    const { result } = renderHook(() => usePaintToggles(), { wrapper });

    await act(async () => { result.current.favorite.mutate({ paintId: 7, value: false }); });

    await waitFor(() => expect(del).toHaveBeenCalledWith('/users/me/favorite-paints/7'));
    expect(flags(EXISTENCES, 7)?.isFavorite).toBe(false);
    expect(flags(FAVORITES, 7)?.isFavorite).toBe(false);
  });

  it('puts every list back and shows the error when the API refuses', async () => {
    const { wrapper, flags } = setup();
    put.mockRejectedValue(new Error('no'));
    const { result } = renderHook(() => usePaintToggles(), { wrapper });

    await act(async () => { result.current.existence.mutate({ paintId: 5, value: true }); });

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('toggleError'));
    expect(flags(FAVORITES, 5)?.inExistences).toBe(false);
    expect(flags(EXPLORE, 5)?.inExistences).toBe(false);
  });

  it('refreshes Favorites and Existences once the call is done, whichever toggle was used', async () => {
    const { client, wrapper } = setup();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const { result } = renderHook(() => usePaintToggles(), { wrapper });

    await act(async () => { result.current.favorite.mutate({ paintId: 6, value: true }); });

    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ['favorites'] }));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['inventory'] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['paints', 'detail'] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['paints', 'harmonies'] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['match', 'color'] });
  });

  it('invalidates Explore lists filtered by favorite or owned when those flags are toggled', async () => {
    const { client, wrapper } = setup();
    const favExplore = ['paints', 'list', { availability: 'any', sort: 'name', favorite: true }];
    const ownedExplore = ['paints', 'list', { availability: 'any', sort: 'name', owned: true }];
    client.setQueryData(favExplore, pages(row(5, { isFavorite: true })));
    client.setQueryData(ownedExplore, pages(row(5, { inExistences: true })));

    const { result } = renderHook(() => usePaintToggles(), { wrapper });

    await act(async () => { result.current.favorite.mutate({ paintId: 5, value: false }); });
    await waitFor(() => expect(client.getQueryState(favExplore)?.isInvalidated).toBe(true));
    expect(client.getQueryState(ownedExplore)?.isInvalidated).toBe(false);
    expect(client.getQueryState(EXPLORE)?.isInvalidated).toBe(false);

    await act(async () => { result.current.existence.mutate({ paintId: 5, value: false }); });
    await waitFor(() => expect(client.getQueryState(ownedExplore)?.isInvalidated).toBe(true));
    expect(client.getQueryState(EXPLORE)?.isInvalidated).toBe(false);
  });
});
