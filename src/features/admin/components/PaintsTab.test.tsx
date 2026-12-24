import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { PAGE_SIZE } from '@/features/paints/constants';
import { renderWithIntl } from '@/test/render';
import { PaintsTab } from './PaintsTab';

vi.mock('next-auth/react', () => ({ getSession: vi.fn() }));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock('@/features/scanner/components/LiveBarcodeScanner', () => ({
  LiveBarcodeScanner: ({ onCode, onClose }: { onCode: (code: string) => void; onClose: () => void }) => (
    <div data-testid="mock-barcode-scanner">
      <button type="button" onClick={() => onCode('8429551709514')}>Simulate scan</button>
      <button type="button" onClick={onClose}>Close</button>
    </div>
  ),
}));

const paint = (over: object) => ({
  id: 1, brandId: 1, brand: 'Vallejo', name: 'Dark Prussian Blue', brandCode: '70.899', category: 'Model Color', hexCode: '#112244',
  isDiscontinued: false, createdAt: '2026-03-04T10:30:00Z', ...over,
});

const renderTab = (items: object[], total = items.length) => {
  const get = vi.spyOn(apiClient, 'get').mockImplementation(async (url: string, config?: { params?: unknown }) => {
    if (url === '/admin/brands') return { data: [{ id: 1, name: 'Vallejo', isActive: true }] };
    const { skip = 0, take = PAGE_SIZE } = (config?.params ?? {}) as { skip?: number; take?: number };
    return { data: { items: items.slice(skip, skip + take), total } };
  });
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

  describe('pagination', () => {
    it('shows Page X of N from PaintListPage.total and moves between pages instead of Load more', async () => {
      const all = Array.from({ length: PAGE_SIZE + 5 }, (_, index) => paint({ id: index + 1, name: `Paint ${index + 1}` }));
      const get = renderTab(all);

      await screen.findByText('Paint 1');
      expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument();
      expect(screen.getByTestId('pagination-status')).toHaveTextContent('Page 1 of 2');
      expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();

      await userEvent.click(screen.getByRole('button', { name: 'Next' }));
      await screen.findByText(`Paint ${PAGE_SIZE + 1}`);
      expect(screen.getByTestId('pagination-status')).toHaveTextContent('Page 2 of 2');
      expect(screen.getByRole('button', { name: 'Previous' })).toBeEnabled();
      expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
      expect(get).toHaveBeenCalledWith('/paints', expect.objectContaining({ params: expect.objectContaining({ skip: PAGE_SIZE, take: PAGE_SIZE }) }));

      await userEvent.click(screen.getByRole('button', { name: 'Previous' }));
      await screen.findByText('Paint 1');
      expect(screen.getByTestId('pagination-status')).toHaveTextContent('Page 1 of 2');
    });

    it('resets back to page 1 when sorting changes', async () => {
      const all = Array.from({ length: PAGE_SIZE + 1 }, (_, index) => paint({ id: index + 1, name: `Paint ${index + 1}` }));
      renderTab(all);

      await screen.findByText('Paint 1');
      await userEvent.click(screen.getByRole('button', { name: 'Next' }));
      await screen.findByText(`Paint ${PAGE_SIZE + 1}`);
      expect(screen.getByTestId('pagination-status')).toHaveTextContent('Page 2 of 2');

      await userEvent.click(screen.getByTestId('sort-name'));
      await waitFor(() => expect(screen.getByTestId('pagination-status')).toHaveTextContent('Page 1 of 2'));
    });

    it('steps back to the previous page when deleting the last paint on a later page', async () => {
      const all = Array.from({ length: PAGE_SIZE + 1 }, (_, index) => paint({ id: index + 1, name: `Paint ${index + 1}` }));
      renderTab(all);
      vi.spyOn(apiClient, 'delete').mockResolvedValue({ status: 204 });

      await screen.findByText('Paint 1');
      await userEvent.click(screen.getByRole('button', { name: 'Next' }));
      await screen.findByText(`Paint ${PAGE_SIZE + 1}`);

      await userEvent.click(screen.getByRole('button', { name: `Delete Paint ${PAGE_SIZE + 1}` }));
      await userEvent.click(await screen.findByTestId('confirm-delete-paints'));

      await waitFor(() => expect(screen.getByTestId('pagination-status')).toHaveTextContent('Page 1 of 2'));
    });
  });

  describe('bottle barcode scan and clear', () => {
    it('scans a barcode into a bottle row and clears it with the clear button', async () => {
      renderTab([paint({})]);
      await screen.findByText('Dark Prussian Blue');

      await userEvent.click(screen.getByTestId('add-paint'));
      await userEvent.click(await screen.findByTestId('bottle-add'));

      const barcodeInput = screen.getByTestId('bottle-barcode');
      expect(screen.queryByTestId('bottle-barcode-clear')).not.toBeInTheDocument();

      await userEvent.click(screen.getByTestId('bottle-barcode-scan'));
      expect(screen.getByTestId('mock-barcode-scanner')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Simulate scan' }));

      expect(barcodeInput).toHaveValue('8429551709514');
      expect(screen.queryByTestId('mock-barcode-scanner')).not.toBeInTheDocument();

      await userEvent.click(screen.getByTestId('bottle-barcode-clear'));
      expect(barcodeInput).toHaveValue('');
      expect(screen.queryByTestId('bottle-barcode-clear')).not.toBeInTheDocument();
    });
  });

  describe('color picker and 409 conflict handling', () => {
    it('keeps the native color picker and hex text field in sync both ways', async () => {
      renderTab([paint({})]);
      await screen.findByText('Dark Prussian Blue');

      await userEvent.click(screen.getByTestId('add-paint'));
      const picker = await screen.findByTestId('paint-color-picker');
      const hexInput = screen.getByTestId('paint-hex');

      await userEvent.type(hexInput, '#1122AA');
      expect(picker).toHaveValue('#1122aa');

      fireEvent.change(picker, { target: { value: '#ff6600' } });
      expect(hexInput).toHaveValue('#FF6600');
    });

    it('shows a 409 duplicate barcode error next to the bottle barcode field', async () => {
      renderTab([paint({})]);
      await screen.findByText('Dark Prussian Blue');
      vi.spyOn(apiClient, 'post').mockRejectedValue({
        response: { status: 409, data: { detail: 'Another paint already has a package with that barcode.' } },
      });

      await userEvent.click(screen.getByTestId('add-paint'));
      await userEvent.selectOptions(await screen.findByTestId('paint-brand'), '1');
      await userEvent.type(screen.getByTestId('paint-name'), 'New Blue');
      await userEvent.click(screen.getByTestId('bottle-add'));
      await userEvent.type(screen.getByTestId('bottle-barcode'), '8429551709514');
      await userEvent.click(screen.getByTestId('save-paint'));

      expect(await screen.findByText('Another paint already has a bottle with that barcode.')).toBeInTheDocument();
      expect(screen.getByTestId('bottle-barcode')).toHaveAttribute('aria-invalid', 'true');
      expect(screen.queryByTestId('paint-error')).not.toBeInTheDocument();
    });

    it('shows a 409 duplicate brand code error next to the brand code field, and an unknown 409 above the buttons', async () => {
      renderTab([paint({})]);
      await screen.findByText('Dark Prussian Blue');
      const post = vi.spyOn(apiClient, 'post').mockRejectedValueOnce({
        response: { status: 409, data: { detail: 'This brand already has a paint with that code.' } },
      }).mockRejectedValueOnce({
        response: { status: 409, data: {} },
      });

      await userEvent.click(screen.getByTestId('add-paint'));
      await userEvent.selectOptions(await screen.findByTestId('paint-brand'), '1');
      await userEvent.type(screen.getByTestId('paint-name'), 'New Blue');
      await userEvent.type(screen.getByTestId('paint-code'), '70.899');
      await userEvent.click(screen.getByTestId('save-paint'));

      expect(await screen.findByText('This brand already has a paint with that code.')).toBeInTheDocument();
      expect(screen.getByTestId('paint-code')).toHaveAttribute('aria-invalid', 'true');

      await userEvent.click(screen.getByTestId('save-paint'));
      expect(await screen.findByTestId('paint-error')).toHaveTextContent('Another paint already uses that code, barcode or name.');
      expect(post).toHaveBeenCalledTimes(2);
    });
  });

  describe('other barcodes', () => {
    it('loads existing other barcodes on edit, validates format, and always sends the full list when removing or adding', async () => {
      vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
        if (url === '/admin/brands') return { data: [{ id: 1, name: 'Vallejo', isActive: true }] };
        if (url === '/paints/1') {
          return {
            data: {
              ...paint({}),
              packages: [],
              otherBarcodes: ['8429551709514', '8429551709521'],
            },
          };
        }
        return { data: { items: [paint({})], total: 1 } };
      });
      const put = vi.spyOn(apiClient, 'put').mockResolvedValue({ data: paint({}) });

      renderWithIntl(<QueryClientProvider client={new QueryClient()}><PaintsTab /></QueryClientProvider>);
      await screen.findByText('Dark Prussian Blue');

      await userEvent.click(screen.getByTestId('edit-paint'));
      const inputs = await screen.findAllByTestId('other-barcode-input');
      expect(inputs).toHaveLength(2);
      expect(inputs[0]).toHaveValue('8429551709514');
      expect(inputs[1]).toHaveValue('8429551709521');

      // Remove the first one, add an invalid one -> blocked by validation.
      await userEvent.click(screen.getAllByTestId('other-barcode-remove')[0]);
      await userEvent.click(screen.getByTestId('other-barcode-add'));
      const afterAdd = screen.getAllByTestId('other-barcode-input');
      await userEvent.type(afterAdd[1], '123');
      await userEvent.click(screen.getByTestId('save-paint'));
      expect(await screen.findByText('A barcode is 6 to 14 digits.')).toBeInTheDocument();
      expect(put).not.toHaveBeenCalled();

      // Remove both so the list is empty -> PUT still sends otherBarcodes: [].
      for (const button of screen.getAllByTestId('other-barcode-remove')) {
        await userEvent.click(button);
      }
      await userEvent.click(screen.getByTestId('save-paint'));

      await waitFor(() => expect(put).toHaveBeenCalledWith(
        '/paints/1',
        expect.objectContaining({ otherBarcodes: [] }),
      ));
    });
  });
});
