import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { useCatalogImport } from './useAdmin';

const importWith = (status: 'Processing' | 'Completed') => ({
  data: { id: 5, fileName: 'a.csv', createdAt: '2026-12-19T10:00:00Z', status, totalRows: 10, succeeded: status === 'Completed' ? 10 : 3, failed: 0, cancelledRows: 0, errors: [] },
});

describe('useCatalogImport', () => {
  it('refreshes the paint lists and Explore the moment the import stops running', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const get = vi.spyOn(apiClient, 'get').mockResolvedValueOnce(importWith('Processing')).mockResolvedValue(importWith('Completed'));
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;

    const { result } = renderHook(() => useCatalogImport(5), { wrapper });
    await waitFor(() => expect(result.current.data?.status).toBe('Processing'));
    expect(invalidate).not.toHaveBeenCalled();

    await result.current.refetch(); // the poll that finds it done
    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ['paints'] }));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['explore'] });
    expect(get).toHaveBeenCalledTimes(2);
  });

  it('does not refresh anything for an import that was already finished when the page opened', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    vi.spyOn(apiClient, 'get').mockResolvedValue(importWith('Completed'));
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;

    const { result } = renderHook(() => useCatalogImport(5), { wrapper });
    await waitFor(() => expect(result.current.data?.status).toBe('Completed'));

    expect(invalidate).not.toHaveBeenCalled();
  });
});
