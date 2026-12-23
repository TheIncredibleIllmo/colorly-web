import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { renderWithIntl } from '@/test/render';
import type { ShoppingListItem } from '../types';
import { ShoppingListView } from './ShoppingListView';

vi.mock('next-auth/react', () => ({ useSession: () => ({ status: 'authenticated' }), getSession: vi.fn() }));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn(), info: vi.fn(), warning: vi.fn() } }));
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...props }: { href: string; children: ReactNode }) => <a href={href} {...props}>{children}</a>,
}));
vi.mock('@/features/paints/components/PaintDetailDialog', () => ({
  PaintDetailDialog: ({ paintId }: { paintId?: number }) => (paintId === undefined ? null : <div data-testid="detail-open">{paintId}</div>),
}));

const item = (overrides: Partial<ShoppingListItem> = {}): ShoppingListItem => ({
  paintId: 10,
  name: 'Mephiston Red',
  nameEs: 'Rojo Mefistón',
  brand: 'Citadel',
  brandCode: '21-03',
  category: 'Base',
  finish: 'Matte',
  hexCode: '#9A1115',
  isDiscontinued: false,
  quantity: 2,
  addedAt: '2026-12-01T10:00:00Z',
  potsOwned: 1,
  isLow: true,
  ...overrides,
});

function renderView(locale: 'en' | 'es' = 'en') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const utils = renderWithIntl(
    <QueryClientProvider client={client}>
      <ShoppingListView />
    </QueryClientProvider>,
    locale,
  );
  return { client, ...utils };
}

describe('ShoppingListView', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.mocked(toast.success).mockReset();
    vi.mocked(toast.error).mockReset();
    vi.mocked(toast.info).mockReset();
    vi.mocked(toast.warning).mockReset();
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
    });
  });

  it('renders the Existences/Shopping list switch and rows with owned count and running low badge', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: {
        items: [
          item({ paintId: 10, potsOwned: 1, isLow: true }),
          item({ paintId: 11, name: 'White', brand: 'Vallejo', brandCode: '70.951', quantity: 1, potsOwned: 0, isLow: false }),
        ],
        total: 2,
      },
    });

    renderView();

    expect(screen.getByTestId('switch-shopping-list')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('switch-existences')).toHaveAttribute('href', '/existences');

    const rows = await screen.findAllByTestId('shopping-list-row');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent('Mephiston Red');
    expect(rows[0]).toHaveTextContent('Citadel · Base · 21-03');
    expect(rows[0]).toHaveTextContent('You have 1');
    expect(rows[0]).toHaveTextContent('Running low');
    expect(rows[1]).not.toHaveTextContent('You have');
    expect(rows[1]).not.toHaveTextContent('Running low');
  });

  it('updates quantity via QuantityStepper and removes a paint with the accessible remove button', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: { items: [item({ paintId: 10, quantity: 2 })], total: 1 } });
    const put = vi.spyOn(apiClient, 'put').mockResolvedValue({});
    const del = vi.spyOn(apiClient, 'delete').mockResolvedValue({});

    renderView();
    await screen.findByTestId('shopping-list-row');

    await userEvent.click(screen.getByRole('button', { name: 'One more pot' }));
    await waitFor(() => expect(put).toHaveBeenCalledWith('/users/me/shopping-list/10', null, { params: { quantity: 3 } }));

    await userEvent.click(screen.getByRole('button', { name: 'Remove Mephiston Red from shopping list' }));
    await waitFor(() => expect(del).toHaveBeenCalledWith('/users/me/shopping-list/10'));
  });

  it('marks a paint as bought, invalidates Existences and toasts the new pot count', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: { items: [item({ paintId: 10 })], total: 1 } });
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { potsOwned: 3 } });

    const { client } = renderView();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    await screen.findByTestId('shopping-list-row');

    await userEvent.click(screen.getByTestId('shopping-bought'));

    await waitFor(() => expect(post).toHaveBeenCalledWith('/users/me/shopping-list/10/bought'));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Added to Existences. You now have 3 pots.'));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['inventory'] });
  });

  it('adds missing recipe paints and reports added, none missing, or limitReached', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: { items: [], total: 0 } });
    const post = vi.spyOn(apiClient, 'post')
      .mockResolvedValueOnce({ data: { added: 2, limitReached: false } })
      .mockResolvedValueOnce({ data: { added: 0, limitReached: false } })
      .mockResolvedValueOnce({ data: { added: 1, limitReached: true } });

    renderView();
    await screen.findByTestId('shopping-list-empty');

    await userEvent.click(screen.getByTestId('add-from-recipes'));
    await waitFor(() => expect(post).toHaveBeenCalledWith('/users/me/shopping-list/from-recipes', null, undefined));
    expect(toast.success).toHaveBeenCalledWith('Added 2 paints to your shopping list.');

    await userEvent.click(screen.getByTestId('add-from-recipes'));
    await waitFor(() => expect(toast.info).toHaveBeenCalledWith('Nothing is missing — you already own or listed everything.'));

    await userEvent.click(screen.getByTestId('add-from-recipes'));
    await waitFor(() => expect(toast.warning).toHaveBeenCalledWith('Added 1 paint, then your shopping list reached its limit.'));
  });

  it('fetches every page when copying the list so unloaded pages are included', async () => {
    const page1 = [item({ paintId: 1, brand: 'Citadel', brandCode: '21-03', name: 'Mephiston Red', quantity: 2 })];
    const page2 = [item({ paintId: 2, brand: 'Vallejo', brandCode: '70.951', name: 'White', quantity: 1 })];
    vi.spyOn(apiClient, 'get').mockImplementation(async (_url, config) => {
      const skip = (config?.params as { skip?: number } | undefined)?.skip ?? 0;
      const take = (config?.params as { take?: number } | undefined)?.take ?? 50;
      if (take === 50) return { data: { items: page1, total: 2 } };
      return { data: { items: skip === 0 ? page1 : page2, total: 2 } };
    });

    renderView();
    await screen.findByTestId('shopping-list-row');

    await userEvent.click(screen.getByTestId('copy-shopping-list'));

    await waitFor(() =>
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        'Citadel\n- 21-03 Mephiston Red x2\n\nVallejo\n- 70.951 White',
      ),
    );
    expect(toast.success).toHaveBeenCalledWith('Shopping list copied.');
  });

  it('uses navigator.share when the device supports it', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: { items: [item({ paintId: 1, brand: 'Citadel', brandCode: '21-03', name: 'Mephiston Red', quantity: 2 })], total: 1 },
    });

    renderView();
    await screen.findByTestId('shopping-list-row');

    await userEvent.click(screen.getByTestId('copy-shopping-list'));

    await waitFor(() => expect(share).toHaveBeenCalledWith({
      title: 'Shopping list',
      text: 'Citadel\n- 21-03 Mephiston Red x2',
    }));
    expect(navigator.clipboard.writeText).not.toHaveBeenCalled();
  });

  it('shows an error state with retry when loading fails', async () => {
    const get = vi.spyOn(apiClient, 'get').mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce({
      data: { items: [], total: 0 },
    });

    renderView();
    const retry = await screen.findByRole('button', { name: 'Try again' });
    await userEvent.click(retry);

    await waitFor(() => expect(get).toHaveBeenCalledTimes(2));
    expect(await screen.findByTestId('shopping-list-empty')).toBeInTheDocument();
  });
});
