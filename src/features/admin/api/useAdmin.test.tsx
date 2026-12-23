import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { IMPORT_LIST_PAGE_SIZE } from '@/config/constants';
import { PAGE_SIZE } from '@/features/paints/constants';
import { NO_FILTERS } from '@/features/paints/lib/paintFilters';
import { apiClient } from '@/lib/api-client';
import { useAdminPaints, useAdminUsersCount, useCatalogImport, useImportList, useImportsCount } from './useAdmin';

const importWith = (status: 'Processing' | 'Completed') => ({
  data: { id: 5, fileName: 'a.csv', createdAt: '2026-12-19T10:00:00Z', status, totalRows: 10, succeeded: status === 'Completed' ? 10 : 3, failed: 0, cancelledRows: 0, errors: [] },
});

const createWrapper = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return { client, wrapper };
};

describe('useCatalogImport', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('refreshes the paint lists and Explore the moment the import stops running', async () => {
    const { client, wrapper } = createWrapper();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const get = vi.spyOn(apiClient, 'get').mockResolvedValueOnce(importWith('Processing')).mockResolvedValue(importWith('Completed'));

    const { result } = renderHook(() => useCatalogImport(5), { wrapper });
    await waitFor(() => expect(result.current.data?.status).toBe('Processing'));
    expect(invalidate).not.toHaveBeenCalled();

    await result.current.refetch(); // the poll that finds it done
    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ['paints'] }));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['explore'] });
    expect(get).toHaveBeenCalledTimes(2);
  });

  it('does not refresh anything for an import that was already finished when the page opened', async () => {
    const { client, wrapper } = createWrapper();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    vi.spyOn(apiClient, 'get').mockResolvedValue(importWith('Completed'));

    const { result } = renderHook(() => useCatalogImport(5), { wrapper });
    await waitFor(() => expect(result.current.data?.status).toBe('Completed'));

    expect(invalidate).not.toHaveBeenCalled();
  });
});

describe('useAdminUsersCount', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('calls GET /admin/users/count with q when set and omits it when blank', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: { total: 42 } });
    const { wrapper } = createWrapper();

    const { result, rerender } = renderHook(({ q }) => useAdminUsersCount(q), { wrapper, initialProps: { q: '' } });
    await waitFor(() => expect(result.current.data).toEqual({ total: 42 }));
    expect(get).toHaveBeenCalledWith('/admin/users/count', expect.objectContaining({ params: { q: undefined } }));

    rerender({ q: 'ana' });
    await waitFor(() => expect(get).toHaveBeenCalledWith('/admin/users/count', expect.objectContaining({ params: { q: 'ana' } })));
  });
});

describe('useAdminPaints', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('fetches one page of paints using skip and take from PAGE_SIZE', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: { items: [], total: 45 } });
    const { wrapper } = createWrapper();

    const { result } = renderHook(() => useAdminPaints({ ...NO_FILTERS, sort: 'newest' }, 2), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual({ items: [], total: 45 }));
    expect(get).toHaveBeenCalledWith('/paints', expect.objectContaining({ params: { sort: 'newest', skip: 2 * PAGE_SIZE, take: PAGE_SIZE } }));
  });
});

describe('useImportList', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('fetches one page of imports with one extra item to detect a following page', async () => {
    const rows = Array.from({ length: IMPORT_LIST_PAGE_SIZE + 1 }, (_, index) => ({ ...importWith('Completed').data, id: index + 1 }));
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: rows });
    const { wrapper } = createWrapper();

    const { result } = renderHook(() => useImportList(1), { wrapper });
    await waitFor(() => expect(result.current.data?.hasMore).toBe(true));
    expect(result.current.data?.items).toHaveLength(IMPORT_LIST_PAGE_SIZE);
    expect(get).toHaveBeenCalledWith('/admin/paints/imports', expect.objectContaining({
      params: { skip: IMPORT_LIST_PAGE_SIZE, take: IMPORT_LIST_PAGE_SIZE + 1 },
    }));
  });
});

describe('useImportsCount', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('calls GET /admin/paints/imports/count and returns the total', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: { total: 23 } });
    const { wrapper } = createWrapper();

    const { result } = renderHook(() => useImportsCount(), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual({ total: 23 }));
    expect(get).toHaveBeenCalledWith('/admin/paints/imports/count', expect.objectContaining({ signal: expect.any(AbortSignal) }));
  });
});
