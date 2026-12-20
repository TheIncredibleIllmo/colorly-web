import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { renderWithIntl } from '@/test/render';
import { PaintsTab } from './PaintsTab';

vi.mock('next-auth/react', () => ({ getSession: vi.fn() }));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const paint = (over: object) => ({
  id: 1, brandId: 1, brand: 'Vallejo', name: 'Dark Prussian Blue', brandCode: '70.899', category: 'Model Color', hexCode: '#112244',
  isDiscontinued: false, createdAt: '2026-03-04T10:30:00Z', ...over,
});

const renderTab = (items: object[]) => {
  const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: { items, total: items.length } });
  renderWithIntl(<QueryClientProvider client={new QueryClient()}><PaintsTab /></QueryClientProvider>);
  return get;
};

describe('PaintsTab', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('lists the newest paints first and says when each was uploaded', async () => {
    const get = renderTab([paint({}), paint({ id: 2, name: 'Old Paint', createdAt: null })]);

    expect(await screen.findByText('Dark Prussian Blue')).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith('/paints', expect.objectContaining({ params: expect.objectContaining({ sort: 'newest' }) }));
    expect(screen.getByRole('columnheader', { name: 'Uploaded' })).toBeInTheDocument();
    const [first, second] = screen.getAllByTestId('admin-paint-uploaded');
    expect(first).toHaveTextContent(/2026/);
    expect(second).toHaveTextContent('—');
  });

  it('shows each paint\'s brand code and barcode', async () => {
    renderTab([paint({ barcode: '8429551709514' }), paint({ id: 2, name: 'No Bottle', brandCode: null, barcode: null })]);

    await screen.findByText('Dark Prussian Blue');

    const [code, noCode] = screen.getAllByTestId('admin-paint-code');
    const [barcode, noBarcode] = screen.getAllByTestId('admin-paint-barcode');
    expect([code.textContent, barcode.textContent]).toEqual(['70.899', '8429551709514']);
    expect([noCode.textContent, noBarcode.textContent]).toEqual(['—', '—']);
  });

  it('sorts by a column when its title is pressed and turns the order round when it is pressed again', async () => {
    const get = renderTab([paint({})]);
    await screen.findByText('Dark Prussian Blue');
    const lastParams = () => (get.mock.calls.at(-1)?.[1] as { params: Record<string, unknown> }).params;

    await userEvent.click(screen.getByTestId('sort-barcode'));
    await waitFor(() => expect(lastParams()).toMatchObject({ sort: 'barcode' }));
    expect(lastParams()).not.toHaveProperty('reverse');
    expect(screen.getByRole('columnheader', { name: 'Barcode' })).toHaveAttribute('aria-sort', 'ascending');

    await userEvent.click(screen.getByTestId('sort-barcode'));
    await waitFor(() => expect(lastParams()).toMatchObject({ sort: 'barcode', reverse: true }));
    expect(screen.getByRole('columnheader', { name: 'Barcode' })).toHaveAttribute('aria-sort', 'descending');

    await userEvent.click(screen.getByTestId('sort-brand'));
    await waitFor(() => expect(lastParams()).toMatchObject({ sort: 'brand' }));
    expect(lastParams()).not.toHaveProperty('reverse'); // a new column starts in its own first order
  });

  it('marks Uploaded as the order the table starts in', async () => {
    renderTab([paint({})]);
    await screen.findByText('Dark Prussian Blue');

    expect(screen.getByRole('columnheader', { name: 'Uploaded' })).toHaveAttribute('aria-sort', 'ascending');
  });

  it('keeps the best match first while searching', async () => {
    const get = renderTab([paint({})]);
    await screen.findByText('Dark Prussian Blue');

    await userEvent.type(screen.getByTestId('paints-search'), 'prussian');

    await waitFor(() => {
      const last = get.mock.calls.at(-1)?.[1] as { params: Record<string, unknown> };
      expect(last.params).toMatchObject({ q: 'prussian' });
      expect(last.params).not.toHaveProperty('sort');
    });
  });

  describe('deleting', () => {
    it('deletes one paint after the Admin confirms', async () => {
      renderTab([paint({}), paint({ id: 2, name: 'Other Blue' })]);
      const del = vi.spyOn(apiClient, 'delete').mockResolvedValue({ status: 204 });
      await screen.findByText('Dark Prussian Blue');

      await userEvent.click(screen.getByRole('button', { name: 'Delete Dark Prussian Blue' }));
      expect(del).not.toHaveBeenCalled();
      await userEvent.click(await screen.findByTestId('confirm-delete-paints'));

      await waitFor(() => expect(del).toHaveBeenCalledWith('/admin/paints/1', expect.anything()));
    });

    it('keeps the paint when the Admin backs out', async () => {
      renderTab([paint({})]);
      const del = vi.spyOn(apiClient, 'delete').mockResolvedValue({ status: 204 });
      await screen.findByText('Dark Prussian Blue');

      await userEvent.click(screen.getByRole('button', { name: 'Delete Dark Prussian Blue' }));
      await userEvent.click(await screen.findByRole('button', { name: 'Keep' }));

      expect(del).not.toHaveBeenCalled();
    });

    it('deletes the selected paints in one request, and says how many', async () => {
      renderTab([paint({}), paint({ id: 2, name: 'Other Blue' }), paint({ id: 3, name: 'Third Blue' })]);
      const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { deleted: [1, 2], notDeleted: [] } });
      await screen.findByText('Dark Prussian Blue');

      const [first, second] = screen.getAllByTestId('select-paint');
      await userEvent.click(first);
      await userEvent.click(second);
      await userEvent.click(screen.getByRole('button', { name: 'Delete selected (2)' }));
      await userEvent.click(await screen.findByTestId('confirm-delete-paints'));

      await waitFor(() => expect(post).toHaveBeenCalledWith('/admin/paints/delete', { ids: [1, 2] }));
      await waitFor(() => expect(screen.queryByTestId('delete-selected')).not.toBeInTheDocument());
    });

    it('selects every paint on screen from the header box', async () => {
      renderTab([paint({}), paint({ id: 2, name: 'Other Blue' })]);
      await screen.findByText('Dark Prussian Blue');

      await userEvent.click(screen.getByTestId('select-all-paints'));

      expect(screen.getByRole('button', { name: 'Delete selected (2)' })).toBeInTheDocument();
    });
  });
});
