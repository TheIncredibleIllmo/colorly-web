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
});
