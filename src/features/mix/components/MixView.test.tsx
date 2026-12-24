import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { renderWithIntl } from '@/test/render';
import { MixView } from './MixView';

const searchParams = vi.hoisted(() => ({ current: new URLSearchParams() }));

vi.mock('next/navigation', () => ({ useSearchParams: () => searchParams.current }));
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a>,
}));
vi.mock('@/features/paints/components/PaintDetailDialog', () => ({
  marksOf: (paint?: { isFavorite?: boolean | null; inExistences?: boolean | null }) =>
    paint ? { isFavorite: paint.isFavorite ?? false, inExistences: paint.inExistences ?? false } : undefined,
  PaintDetailDialog: ({ paintId }: { paintId?: number }) => (paintId === undefined ? null : <div data-testid="detail-open">{paintId}</div>),
}));

const MOCK_PAINTS = [
  { id: 1, name: 'Mephiston Red', brand: 'Citadel', brandCode: '21-03', hexCode: '#9A1115' },
  { id: 2, name: 'Averland Sunset', brand: 'Citadel', brandCode: '21-07', hexCode: '#FBB81C' },
  { id: 3, name: 'Chaos Black', brand: 'Citadel', brandCode: '21-25', hexCode: '#111111' },
  { id: 4, name: 'White Scar', brand: 'Citadel', brandCode: '22-57', hexCode: '#FFFFFF' },
  { id: 5, name: 'Macragge Blue', brand: 'Citadel', brandCode: '21-08', hexCode: '#0F3D7C' },
  { id: 6, name: 'Warpstone Glow', brand: 'Citadel', brandCode: '22-23', hexCode: '#0F702A' },
  { id: 7, name: 'Stormshield', brand: 'Citadel', brandCode: '27-05', hexCode: null },
];

vi.mock('@/features/recipes/components/PaintPicker', () => ({
  PaintPicker: ({ onPick }: { onPick: (paint: (typeof MOCK_PAINTS)[number]) => void }) => (
    <div data-testid="mock-paint-picker">
      {MOCK_PAINTS.map((paint) => (
        <button
          key={paint.id}
          type="button"
          data-testid={`mock-pick-paint-${paint.id}`}
          onClick={() => onPick(paint)}
        >
          Pick {paint.name}
        </button>
      ))}
    </div>
  ),
}));

const renderMix = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderWithIntl(
    <QueryClientProvider client={client}>
      <MixView />
    </QueryClientProvider>,
  );
};

describe('MixView', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    searchParams.current = new URLSearchParams();
  });

  it('combines 2 to 6 paints, adjusts parts, shows the mixed color and closest paints, and links Save as recipe with ratios summing to 1', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: {
        hexCode: '#C95A19',
        closest: [
          {
            paintId: 20,
            brand: 'Vallejo',
            category: 'Model Color',
            name: 'Vermilion',
            hexCode: '#CC5518',
            isDiscontinued: false,
            deltaE: 1.8,
            confidence: 93.2,
            matchQuality: 'Excellent',
            inExistences: true,
            isFavorite: false,
          },
        ],
      },
    });

    renderMix();

    expect(screen.getByTestId('switch-mix')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('mix-mode-combine')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('mix-need-more')).toBeInTheDocument();

    // Clear paint is rejected.
    await userEvent.click(screen.getByTestId('mock-pick-paint-7'));
    expect(screen.getByTestId('mix-paint-no-color')).toBeInTheDocument();

    // Pick first paint, reject duplicate, then pick second paint.
    await userEvent.click(screen.getByTestId('mock-pick-paint-1'));
    await userEvent.click(screen.getByTestId('mock-pick-paint-1'));
    expect(screen.getByTestId('mix-paint-duplicate')).toBeInTheDocument();

    await userEvent.click(screen.getByTestId('mock-pick-paint-2'));
    expect(screen.getByTestId('mix-paints-count')).toHaveTextContent('2 of 6 paints');

    // Increase first paint to 2 parts -> ratios 0.67 and 0.33.
    await userEvent.click(screen.getByRole('button', { name: 'Increase parts of Mephiston Red' }));
    expect(screen.getAllByTestId('mix-parts-value')[0]).toHaveTextContent('2');

    await waitFor(() => expect(post).toHaveBeenCalledWith(
      '/paints/mix',
      { paints: [{ paintId: 1, parts: 2 }, { paintId: 2, parts: 1 }] },
      expect.anything(),
    ));

    expect(await screen.findByTestId('mix-result-hex')).toHaveTextContent('#C95A19');
    expect(screen.getByTestId('mix-result-estimate')).toHaveTextContent(/estimate/i);
    expect(screen.getByTestId('mix-combine-save-recipe')).toHaveAttribute('href', '/recipes/new?paintId=1:0.67,2:0.33');
    expect(screen.getByTestId('mix-result-open-wheel')).toHaveAttribute('href', '/match/wheel?hex=C95A19');
    expect(screen.getByTestId('match-row')).toHaveTextContent('Vermilion');
    expect(screen.getByTestId('match-confidence')).toHaveTextContent('93% match');

    // Adding up to 6 paints hides the picker.
    for (const id of [3, 4, 5, 6]) {
      await userEvent.click(screen.getByTestId(`mock-pick-paint-${id}`));
    }
    expect(screen.getByTestId('mix-paints-count')).toHaveTextContent('6 of 6 paints');
    expect(screen.queryByTestId('mock-paint-picker')).not.toBeInTheDocument();
  });

  it('opens directly in Reach a color mode when a valid hex query parameter is given', async () => {
    searchParams.current = new URLSearchParams('hex=9a1115');
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { single: null, mixes: [] } });

    renderMix();

    expect(screen.getByTestId('mix-mode-reach')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('mix-target-hex')).toHaveValue('#9A1115');
    expect(screen.getByTestId('mix-reach-target-hex')).toHaveTextContent('#9A1115');
    expect(screen.getByTestId('mix-suggestions')).toBeInTheDocument();

    await userEvent.click(screen.getByTestId('suggest-mixes-button'));
    await waitFor(() => expect(post).toHaveBeenCalledWith('/paints/suggest-mixes', { r: 154, g: 17, b: 21 }));
  });

  it('ignores an invalid hex query parameter and lets the user choose a target by hex or paint in Reach a color mode', async () => {
    searchParams.current = new URLSearchParams('hex=not-a-hex');
    renderMix();

    // Invalid hex falls back to Combine mode.
    expect(screen.getByTestId('mix-mode-combine')).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(screen.getByTestId('mix-mode-reach'));
    expect(screen.getByTestId('mix-reach-empty')).toBeInTheDocument();

    // Invalid typed hex shows an error.
    await userEvent.type(screen.getByTestId('mix-target-hex'), '#123');
    expect(screen.getByTestId('mix-target-hex-error')).toBeInTheDocument();
    expect(screen.queryByTestId('mix-suggestions')).not.toBeInTheDocument();

    // Picking a paint sets the hex and mounts MixSuggestionsSection.
    await userEvent.click(screen.getByTestId('mock-pick-paint-2'));
    expect(screen.getByTestId('mix-target-hex')).toHaveValue('#FBB81C');
    expect(screen.getByTestId('mix-suggestions')).toBeInTheDocument();

    // Native color picker updates the target hex too.
    fireEvent.change(screen.getByTestId('mix-target-picker'), { target: { value: '#00ff88' } });
    expect(screen.getByTestId('mix-target-hex')).toHaveValue('#00FF88');
  });
});
