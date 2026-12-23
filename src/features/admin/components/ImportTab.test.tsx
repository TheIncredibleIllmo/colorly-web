import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { IMPORT_LIST_PAGE_SIZE } from '@/config/constants';
import { apiClient } from '@/lib/api-client';
import { renderWithIntl } from '@/test/render';
import { ImportTab } from './ImportTab';

vi.mock('next-auth/react', () => ({ getSession: vi.fn() }));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const catalogImport = (over: object) => ({
  id: 1, fileName: 'paints.csv', createdAt: '2026-03-04T10:30:00Z', uploadedByEmail: 'ana@example.com', status: 'Completed',
  totalRows: 10, succeeded: 10, failed: 0, cancelledRows: 0, errors: [], ...over,
});

/** The list route answers with `all` from `skip`, at most `take`; the count route with `all.length`; the detail route with the one asked for. */
const serve = (all: ReturnType<typeof catalogImport>[], options?: { countFails?: boolean }) =>
  vi.spyOn(apiClient, 'get').mockImplementation(async (url: string, config?: { params?: unknown }) => {
    if (url === '/admin/paints/imports/count') {
      if (options?.countFails) throw new Error('count failed');
      return { data: { total: all.length } };
    }
    if (url === '/admin/paints/imports') {
      const { skip = 0, take = 20 } = (config?.params ?? {}) as { skip?: number; take?: number };
      return { data: all.slice(skip, skip + take) };
    }
    return { data: all.find((item) => url.endsWith(`/${item.id}`)) };
  });

const renderTab = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderWithIntl(<QueryClientProvider client={client}><ImportTab /></QueryClientProvider>);
};

describe('ImportTab', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('offers to undo a finished import, with a full progress bar, who uploaded it and when', async () => {
    serve([catalogImport({})]);
    renderTab();
    const card = await screen.findByTestId('import-card');

    expect(within(card).getByTestId('cancel-import')).toHaveTextContent('Undo import');
    expect(within(card).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
    expect(within(card).getByTestId('import-uploaded')).toHaveTextContent(/Uploaded .*2026.* by ana@example\.com/);

    await userEvent.click(within(card).getByTestId('cancel-import'));
    expect(await screen.findByText('Undo this import?')).toBeInTheDocument();
  });

  it('offers to cancel an import that is still running', async () => {
    serve([catalogImport({ status: 'Processing', succeeded: 3 })]);
    renderTab();
    const card = await screen.findByTestId('import-card');

    expect(within(card).getByTestId('cancel-import')).toHaveTextContent('Cancel import');
    expect(within(card).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '30');
  });

  it('has no button and no bar on a cancelled import, and leaves the uploader out when it has no email', async () => {
    serve([catalogImport({ status: 'Cancelled', uploadedByEmail: null, cancelledRows: 10 })]);
    renderTab();
    const card = await screen.findByTestId('import-card');

    expect(within(card).queryByTestId('cancel-import')).not.toBeInTheDocument();
    expect(within(card).queryByRole('progressbar')).not.toBeInTheDocument();
    expect(within(card).getByTestId('import-uploaded')).not.toHaveTextContent(' by ');
  });

  it('computes total pages from GET /admin/paints/imports/count and pages through imports with Previous and Next', async () => {
    const all = Array.from({ length: IMPORT_LIST_PAGE_SIZE + 2 }, (_, index) => catalogImport({ id: index + 1, fileName: `file${index + 1}.csv` }));
    const get = serve(all);
    renderTab();
    await waitFor(() => expect(screen.getAllByTestId('import-card')).toHaveLength(IMPORT_LIST_PAGE_SIZE));
    expect(get).toHaveBeenCalledWith('/admin/paints/imports', expect.objectContaining({ params: { take: IMPORT_LIST_PAGE_SIZE + 1, skip: 0 } }));
    expect(get).toHaveBeenCalledWith('/admin/paints/imports/count', expect.objectContaining({ signal: expect.any(AbortSignal) }));
    expect(await screen.findByText('Page 1 of 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();

    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(screen.getAllByTestId('import-card')).toHaveLength(2));
    expect(get).toHaveBeenCalledWith('/admin/paints/imports', expect.objectContaining({ params: { take: IMPORT_LIST_PAGE_SIZE + 1, skip: IMPORT_LIST_PAGE_SIZE } }));
    expect(screen.getByTestId('pagination-status')).toHaveTextContent('Page 2 of 2');
    expect(screen.getByRole('button', { name: 'Previous' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Previous' }));
    await waitFor(() => expect(screen.getAllByTestId('import-card')).toHaveLength(IMPORT_LIST_PAGE_SIZE));
    expect(screen.getByTestId('pagination-status')).toHaveTextContent('Page 1 of 2');
  });

  it('disables both Previous and Next when exactly one page exists', async () => {
    serve(Array.from({ length: IMPORT_LIST_PAGE_SIZE }, (_, index) => catalogImport({ id: index + 1 })));
    renderTab();
    await waitFor(() => expect(screen.getAllByTestId('import-card')).toHaveLength(IMPORT_LIST_PAGE_SIZE));
    expect(await screen.findByText('Page 1 of 1')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('falls back to "Page X" with Next enabled when the count request fails', async () => {
    serve(Array.from({ length: IMPORT_LIST_PAGE_SIZE + 1 }, (_, index) => catalogImport({ id: index + 1 })), { countFails: true });
    renderTab();
    await waitFor(() => expect(screen.getAllByTestId('import-card')).toHaveLength(IMPORT_LIST_PAGE_SIZE));
    expect(screen.getByTestId('pagination-status')).toHaveTextContent('Page 1');
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
  });
});
