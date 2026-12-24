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
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => <a href={href} {...props}>{children}</a>,
}));
const paintDetails = vi.hoisted(() => ({
  byId: {} as Record<number, {
    id: number; brandId: number; brand: string; name: string; hexCode: string | null; isDiscontinued: boolean;
    packages?: { id: number; volumeMl: number; packageCode: string; barcode: string; barcodeDerived: boolean }[];
    otherBarcodes?: string[];
    topEquivalencies?: { paintId: number; name: string; brand: string; hexCode: string; confidence: number; matchQuality: string; inExistences?: boolean | null; isFavorite?: boolean | null }[];
  }>,
}));
vi.mock('../api/usePaintDetail', () => ({
  usePaintDetail: (paintId?: number) => {
    if (paintId === undefined) return { isError: false, data: undefined };
    const found = paintDetails.byId[paintId] ?? {
      id: 7, brandId: 1, brand: 'Vallejo', name: 'Dark Prussian Blue', hexCode: '#112244', isDiscontinued: false,
      packages: [{ id: 1, volumeMl: 17, packageCode: '70.899', barcode: '8429551708997', barcodeDerived: true }],
      topEquivalencies: withSimilar.matches,
    };
    return { isError: false, data: found };
  },
}));

const marks = (isFavorite: boolean, inExistences: boolean) => ({ isFavorite, inExistences });
const dialog = (props: Partial<Parameters<typeof PaintDetailDialog>[0]>) => (
  <QueryClientProvider client={client}><PaintDetailDialog paintId={7} onClose={vi.fn()} {...props} /></QueryClientProvider>
);
const client = new QueryClient();

const withSimilar = vi.hoisted(() => ({
  matches: [] as { paintId: number; name: string; brand: string; hexCode: string; confidence: number; matchQuality: string; inExistences?: boolean | null; isFavorite?: boolean | null }[],
}));

describe('PaintDetailDialog toggles', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    status = 'authenticated';
  });

  it('renders the paint color as a full-width 7rem band with an accessible label', async () => {
    renderWithIntl(dialog({}));

    const band = await screen.findByRole('img', { name: '#112244' });
    expect(band).toHaveClass('h-28', 'w-full', 'rounded-xl', 'border');
    expect(band).toHaveStyle({ backgroundColor: '#112244' });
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

  it('does not put focus on the heart when it opens, so no tooltip pops up on its own', async () => {
    renderWithIntl(dialog({ marks: marks(true, false) }));

    const heart = await screen.findByTestId('favorite-toggle');

    expect(heart).not.toHaveFocus();
    expect(screen.queryByText('Remove from favorites', { selector: '[data-slot="tooltip-content"]' })).not.toBeInTheDocument();
  });

  it('shows the barcode without a note about where it came from', async () => {
    renderWithIntl(dialog({}));

    expect(await screen.findByText(/8429551708997/)).toBeInTheDocument();
    expect(screen.queryByText(/worked out/i)).not.toBeInTheDocument();
    expect(screen.queryByTestId('other-barcodes')).not.toBeInTheDocument();
  });

  it('shows other barcodes under the bottle barcodes when present', async () => {
    paintDetails.byId[7] = {
      id: 7, brandId: 1, brand: 'Vallejo', name: 'Dark Prussian Blue', hexCode: '#112244', isDiscontinued: false,
      packages: [{ id: 1, volumeMl: 17, packageCode: '70.899', barcode: '8429551708997', barcodeDerived: false }],
      otherBarcodes: ['8429551708991', '8429551708992'],
      topEquivalencies: [],
    };
    renderWithIntl(dialog({}));

    expect(await screen.findByTestId('other-barcodes')).toHaveTextContent(
      'Also sold with these barcodes: 8429551708991, 8429551708992',
    );
    paintDetails.byId = {};
  });

  it('shows "Mix this color with paints I own" only when signed in and the paint has a color', async () => {
    const { unmount } = renderWithIntl(dialog({}));
    expect(await screen.findByTestId('mix-this-color')).toHaveAttribute('href', '/recipes/mix?hex=112244');
    unmount();

    status = 'unauthenticated';
    const { unmount: unmountSignedOut } = renderWithIntl(dialog({}));
    await screen.findByText('Dark Prussian Blue');
    expect(screen.queryByTestId('mix-this-color')).not.toBeInTheDocument();
    unmountSignedOut();

    status = 'authenticated';
    paintDetails.byId[7] = {
      id: 7, brandId: 1, brand: 'Vallejo', name: 'Matte Varnish', hexCode: null, isDiscontinued: false,
      packages: [], topEquivalencies: [],
    };
    renderWithIntl(dialog({}));
    await screen.findByText('Matte Varnish');
    expect(screen.queryByTestId('mix-this-color')).not.toBeInTheDocument();
    paintDetails.byId = {};
  });
});

describe('PaintDetailDialog similar paints', () => {
  beforeEach(() => {
    status = 'authenticated';
    withSimilar.matches = [];
    paintDetails.byId = {};
  });

  it('keeps the closest paints of other brands behind a button, and says so when there are none yet', async () => {
    renderWithIntl(dialog({}));

    expect(screen.queryByTestId('similar-list')).not.toBeInTheDocument();
    await userEvent.click(await screen.findByTestId('similar-toggle'));

    expect(screen.getByTestId('similar-list')).toHaveTextContent('No paints from other brands yet.');
  });

  it('lists up to five matches with their score when the button is pressed, and hides them again', async () => {
    withSimilar.matches = Array.from({ length: 5 }, (_, index) => ({ paintId: 100 + index, name: `Match ${index}`, brand: 'Citadel', hexCode: '#112255', confidence: 90 - index, matchQuality: 'Good' }));
    renderWithIntl(dialog({}));

    await userEvent.click(await screen.findByTestId('similar-toggle'));
    const rows = screen.getAllByTestId('similar-row');
    expect(rows).toHaveLength(5);
    expect(rows[0]).toHaveTextContent('Match 0 · Citadel');
    expect(rows[0]).toHaveTextContent('90% match');

    await userEvent.click(screen.getByTestId('similar-toggle'));
    expect(screen.queryByTestId('similar-list')).not.toBeInTheDocument();
  });

  it('opens a similar paint in the same dialog and returns to the previous paint with Back', async () => {
    withSimilar.matches = [{ paintId: 100, name: 'Kantor Blue', brand: 'Citadel', hexCode: '#112255', confidence: 92, matchQuality: 'Good' }];
    paintDetails.byId[100] = { id: 100, brandId: 2, brand: 'Citadel', name: 'Kantor Blue', hexCode: '#112255', isDiscontinued: false, packages: [], topEquivalencies: [] };

    renderWithIntl(dialog({ pots: 3 }));
    expect(await screen.findByText('Dark Prussian Blue')).toBeInTheDocument();
    expect(screen.queryByTestId('detail-back')).not.toBeInTheDocument();
    expect(screen.getByTestId('add-to-recipe')).toHaveAttribute('href', '/recipes/new?paintId=7');

    await userEvent.click(screen.getByTestId('similar-toggle'));
    await userEvent.click(screen.getByTestId('similar-row'));

    expect(await screen.findByText('Kantor Blue')).toBeInTheDocument();
    expect(screen.getByTestId('detail-back')).toBeInTheDocument();
    expect(screen.getByTestId('add-to-recipe')).toHaveAttribute('href', '/recipes/new?paintId=100');
    expect(screen.queryByText('Pots you own')).not.toBeInTheDocument();

    await userEvent.click(screen.getByTestId('detail-back'));
    expect(await screen.findByText('Dark Prussian Blue')).toBeInTheDocument();
    expect(screen.queryByTestId('detail-back')).not.toBeInTheDocument();
    expect(screen.getByText('Pots you own')).toBeInTheDocument();
  });

  it('links Add to recipe to /recipes/new?paintId even when signed out so AuthGate handles sign-in', async () => {
    status = 'unauthenticated';
    renderWithIntl(dialog({}));

    expect(await screen.findByTestId('add-to-recipe')).toHaveAttribute('href', '/recipes/new?paintId=7');
  });

  it('shows owned and favorite marks on similar paints only when true', async () => {
    withSimilar.matches = [
      { paintId: 100, name: 'Kantor Blue', brand: 'Citadel', hexCode: '#112255', confidence: 92, matchQuality: 'Good', inExistences: true, isFavorite: true },
      { paintId: 101, name: 'Night Blue', brand: 'AK', hexCode: '#112266', confidence: 88, matchQuality: 'Good', inExistences: null, isFavorite: undefined },
    ];
    renderWithIntl(dialog({}));

    await userEvent.click(await screen.findByTestId('similar-toggle'));
    expect(screen.getAllByTestId('owned-mark')).toHaveLength(1);
    expect(screen.getAllByTestId('favorite-mark')).toHaveLength(1);
  });
});

describe('PaintDetailDialog shopping list and harmonies', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    status = 'authenticated';
    withSimilar.matches = [];
    paintDetails.byId = {};
    client.clear();
  });

  it('adds the paint to the shopping list when signed in, and links to /login when signed out', async () => {
    const put = vi.spyOn(apiClient, 'put').mockResolvedValue({});
    const { unmount } = renderWithIntl(dialog({}));

    await userEvent.click(await screen.findByTestId('add-to-shopping-list'));
    await waitFor(() => expect(put).toHaveBeenCalledWith('/users/me/shopping-list/7'));
    unmount();

    status = 'unauthenticated';
    renderWithIntl(dialog({}));
    expect(await screen.findByTestId('add-to-shopping-list')).toHaveAttribute('href', '/login');
  });

  it('loads harmonies only when opened, supports owned-only signed in, and navigates with Back', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: [
        {
          kind: 'Shadow',
          targetHex: '#0A1025',
          matches: [
            { paintId: 201, name: 'Night Lords Blue', brand: 'Citadel', hexCode: '#0A1028', isDiscontinued: false, deltaE: 1, confidence: 96, matchQuality: 'Excellent', inExistences: true, isFavorite: false },
          ],
        },
        {
          kind: 'Highlight',
          targetHex: '#335599',
          matches: [],
        },
      ],
    });
    paintDetails.byId[201] = { id: 201, brandId: 2, brand: 'Citadel', name: 'Night Lords Blue', hexCode: '#0A1028', isDiscontinued: false, packages: [], topEquivalencies: [] };

    renderWithIntl(dialog({}));
    await screen.findByText('Dark Prussian Blue');
    expect(get).not.toHaveBeenCalled();

    await userEvent.click(screen.getByTestId('harmonies-toggle'));
    await waitFor(() => expect(get).toHaveBeenCalledWith('/paints/7/harmonies', expect.objectContaining({ params: undefined })));
    expect(screen.getByTestId('harmonies-open-wheel')).toHaveAttribute('href', '/match/wheel?hex=112244');
    expect(await screen.findByText('Shadow')).toBeInTheDocument();
    expect(screen.getByText('Highlight')).toBeInTheDocument();
    expect(screen.getByTestId('harmony-row')).toHaveTextContent('Night Lords Blue · Citadel');

    // Toggle "Only paints I own"
    await userEvent.click(screen.getByTestId('harmonies-owned-switch'));
    await waitFor(() => expect(get).toHaveBeenCalledWith('/paints/7/harmonies', expect.objectContaining({ params: { owned: true } })));

    // Clicking a harmony paint opens it in the same dialog with Back
    await userEvent.click(screen.getByTestId('harmony-row'));
    expect(await screen.findByText('Night Lords Blue')).toBeInTheDocument();
    expect(screen.getByTestId('detail-back')).toBeInTheDocument();
    await userEvent.click(screen.getByTestId('detail-back'));
    expect(await screen.findByText('Dark Prussian Blue')).toBeInTheDocument();
  });

  it('hides the Only paints I own switch and never sends owned=true when signed out', async () => {
    status = 'unauthenticated';
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] });

    renderWithIntl(dialog({}));
    await userEvent.click(await screen.findByTestId('harmonies-toggle'));

    await waitFor(() => expect(get).toHaveBeenCalledWith('/paints/7/harmonies', expect.objectContaining({ params: undefined })));
    expect(screen.queryByTestId('harmonies-owned-switch')).not.toBeInTheDocument();
    expect(screen.queryByTestId('harmonies-open-wheel')).not.toBeInTheDocument();
  });
});
