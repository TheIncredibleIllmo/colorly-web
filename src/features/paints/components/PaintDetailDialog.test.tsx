import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { apiClient } from '@/lib/api-client';
import en from '../../../../messages/en.json';
import { renderWithIntl } from '@/test/render';
import { PaintDetailDialog } from './PaintDetailDialog';

let status = 'authenticated';
vi.mock('next-auth/react', () => ({ useSession: () => ({ status }) }));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock('../api/usePaintDetail', () => ({
  usePaintDetail: () => ({
    isError: false,
    data: { id: 7, brandId: 1, brand: 'Vallejo', name: 'Dark Prussian Blue', hexCode: '#112244', isDiscontinued: false, packages: [], topEquivalencies: [] },
  }),
}));

const marks = (isFavorite: boolean, inExistences: boolean) => ({ isFavorite, inExistences });
const dialog = (props: Partial<Parameters<typeof PaintDetailDialog>[0]>) => (
  <QueryClientProvider client={client}><PaintDetailDialog paintId={7} onClose={vi.fn()} {...props} /></QueryClientProvider>
);
const client = new QueryClient();

describe('PaintDetailDialog toggles', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    status = 'authenticated';
  });

  it('shows the heart and the box with the marks the list has', async () => {
    renderWithIntl(dialog({ marks: marks(true, false) }));

    expect(await screen.findByTestId('favorite-toggle')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('existence-toggle')).toHaveAttribute('aria-pressed', 'false');
  });

  it('adds the paint to Existences from the dialog', async () => {
    const put = vi.spyOn(apiClient, 'put').mockResolvedValue({});
    renderWithIntl(dialog({ marks: marks(false, false) }));

    await userEvent.click(await screen.findByTestId('existence-toggle'));

    await waitFor(() => expect(put).toHaveBeenCalledWith('/users/me/inventory/7'));
    expect(screen.getByTestId('existence-toggle')).toHaveAttribute('aria-pressed', 'true');
  });

  it('keeps the pressed state, and can be pressed again, when the list drops the paint', async () => {
    vi.spyOn(apiClient, 'put').mockResolvedValue({});
    const del = vi.spyOn(apiClient, 'delete').mockResolvedValue({});
    const withIntl = (ui: React.ReactElement) => <NextIntlClientProvider locale="en" messages={en}>{ui}</NextIntlClientProvider>;
    const { rerender } = render(withIntl(dialog({ marks: marks(true, false) })));

    await userEvent.click(await screen.findByTestId('favorite-toggle')); // un-heart
    rerender(withIntl(dialog({ marks: undefined }))); // Favorites no longer lists it

    expect(screen.getByTestId('favorite-toggle')).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(screen.getByTestId('favorite-toggle'));
    await waitFor(() => expect(screen.getByTestId('favorite-toggle')).toHaveAttribute('aria-pressed', 'true'));
    expect(del).toHaveBeenCalledTimes(1);
  });

  it('shows no heart or box to a visitor who is not signed in', async () => {
    status = 'unauthenticated';
    renderWithIntl(dialog({ marks: marks(false, false) }));

    await screen.findByText('Dark Prussian Blue');
    expect(screen.queryByTestId('favorite-toggle')).not.toBeInTheDocument();
  });
});
