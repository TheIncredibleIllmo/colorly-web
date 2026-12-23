import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { renderWithIntl } from '@/test/render';
import { PaintCollectionView } from './PaintCollectionView';

vi.mock('next-auth/react', () => ({ useSession: () => ({ status: 'authenticated' }), getSession: vi.fn() }));
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }));
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...props }: { href: string; children: ReactNode }) => <a href={href} {...props}>{children}</a>,
  useRouter: () => ({ replace: vi.fn() }),
}));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

describe('PaintCollectionView Existences switch and running low toggle', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.mocked(toast.success).mockReset();
    vi.mocked(toast.error).mockReset();
  });

  it('shows the Existences/Shopping list switch and toggles running low with toast', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/explore/brands') return { data: [] };
      return {
        data: {
          total: 1,
          items: [{
            paintId: 7, name: 'Mephiston Red', brand: 'Citadel', brandCode: '21-03', category: 'Base', finish: 'Matte',
            hexCode: '#9A1115', isDiscontinued: false, isFavorite: false, addedAt: '2026-12-01T10:00:00Z', quantity: 1, isLow: false,
          }],
        },
      };
    });
    const put = vi.spyOn(apiClient, 'put').mockResolvedValue({});

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    renderWithIntl(
      <QueryClientProvider client={client}>
        <PaintCollectionView kind="existences" />
      </QueryClientProvider>,
    );

    expect(screen.getByTestId('switch-existences')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('switch-shopping-list')).toHaveAttribute('href', '/shopping-list');

    const toggle = await screen.findByTestId('running-low-toggle');
    expect(toggle).toHaveAttribute('aria-pressed', 'false');

    await userEvent.click(toggle);

    await waitFor(() => expect(put).toHaveBeenCalledWith('/users/me/inventory/7/low', null, { params: { isLow: true } }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Marked as running low and added to your shopping list.'));
  });

  it('does not show the Existences/Shopping list switch or running low toggle on Favorites', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/explore/brands') return { data: [] };
      return { data: { total: 0, items: [] } };
    });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    renderWithIntl(
      <QueryClientProvider client={client}>
        <PaintCollectionView kind="favorites" />
      </QueryClientProvider>,
    );

    await screen.findByTestId('collection-empty');
    expect(screen.queryByTestId('existences-switch')).not.toBeInTheDocument();
    expect(screen.queryByTestId('running-low-toggle')).not.toBeInTheDocument();
  });
});
