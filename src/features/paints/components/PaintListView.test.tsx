import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { renderWithIntl } from '@/test/render';
import { PaintListView } from './PaintListView';

let authStatus: 'authenticated' | 'unauthenticated' = 'unauthenticated';
let queryString = '';

vi.mock('next-auth/react', () => ({ useSession: () => ({ status: authStatus }) }));
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(queryString) }));
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => <a href={href} {...props}>{children}</a>,
  useRouter: () => ({ replace: vi.fn() }),
}));
vi.mock('../api/useExploreBrands', () => ({ useExploreBrands: () => ({ data: [] }) }));
vi.mock('../api/useExploreBrand', () => ({ useExploreBrand: () => ({ data: undefined }) }));

describe('PaintListView shared links', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    authStatus = 'unauthenticated';
    queryString = '';
  });

  it('drops owned and favorite from a shared URL when signed out so no 401 is triggered', async () => {
    queryString = 'owned=true&favorite=true';
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: { items: [{ id: 1, brandId: 1, brand: 'Vallejo', name: 'White', isDiscontinued: false }], total: 1 },
    });

    renderWithIntl(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <PaintListView />
      </QueryClientProvider>,
    );

    expect(await screen.findByText('White')).toBeInTheDocument();
    await waitFor(() => expect(get).toHaveBeenCalledWith('/paints', expect.objectContaining({ params: { sort: 'name', skip: 0, take: 20 } })));
    expect(screen.queryByTestId('active-filters-bar')).not.toBeInTheDocument();
  });

  it('keeps owned and favorite from the URL when signed in', async () => {
    authStatus = 'authenticated';
    queryString = 'owned=true&favorite=true';
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: { items: [{ id: 1, brandId: 1, brand: 'Vallejo', name: 'White', isDiscontinued: false }], total: 1 },
    });

    renderWithIntl(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <PaintListView />
      </QueryClientProvider>,
    );

    expect(await screen.findByText('White')).toBeInTheDocument();
    await waitFor(() =>
      expect(get).toHaveBeenCalledWith(
        '/paints',
        expect.objectContaining({ params: { owned: 'true', favorite: 'true', sort: 'name', skip: 0, take: 20 } }),
      ),
    );
    expect(screen.getByTestId('active-filters-summary')).toHaveTextContent('I own it · Favorites');
  });
});
