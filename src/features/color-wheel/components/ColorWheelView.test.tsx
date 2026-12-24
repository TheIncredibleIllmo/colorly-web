import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api-client';
import { renderWithIntl } from '@/test/render';
import { DEFAULT_WHEEL_HEX } from '../constants';
import { harmonyColors } from '../lib/harmonies';
import { wheelHex, wheelOfHex } from '../lib/painterWheel';
import { ColorWheelView } from './ColorWheelView';

const searchParams = vi.hoisted(() => ({ current: new URLSearchParams() }));
const replace = vi.fn();

vi.mock('next/navigation', () => ({ useSearchParams: () => searchParams.current }));
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a>,
  useRouter: () => ({ replace }),
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/features/paints/components/PaintDetailDialog', () => ({
  marksOf: (paint?: { isFavorite?: boolean | null; inExistences?: boolean | null }) =>
    paint ? { isFavorite: paint.isFavorite ?? false, inExistences: paint.inExistences ?? false } : undefined,
  PaintDetailDialog: ({ paintId }: { paintId?: number }) =>
    paintId === undefined ? null : <div data-testid="detail-open">{paintId}</div>,
}));

const MOCK_PICKER_PAINTS = [
  { id: 10, name: 'Mephiston Red', nameEs: 'Rojo Mefistón', brand: 'Citadel', brandCode: '21-03', hexCode: '#9A1115' },
  { id: 11, name: 'Stormshield', nameEs: null, brand: 'Citadel', brandCode: '27-05', hexCode: null },
];

vi.mock('@/features/recipes/components/PaintPicker', () => ({
  PaintPicker: ({ onPick }: { onPick: (paint: (typeof MOCK_PICKER_PAINTS)[number]) => void }) => (
    <div data-testid="mock-paint-picker">
      {MOCK_PICKER_PAINTS.map((paint) => (
        <button
          key={paint.id}
          type="button"
          data-testid={`mock-pick-${paint.id}`}
          onClick={() => onPick(paint)}
        >
          {paint.name}
        </button>
      ))}
    </div>
  ),
}));

const makeMatches = (colors: string[]) =>
  colors.map((hexCode, colorIndex) => ({
    hexCode,
    matches: [
      {
        paintId: colorIndex * 10 + 1,
        brand: 'Citadel',
        category: 'Base',
        name: `Closest ${colorIndex}`,
        hexCode,
        isDiscontinued: false,
        deltaE: 1.2,
        confidence: 95,
        matchQuality: 'ExcellentMatch',
        inExistences: colorIndex === 0,
        isFavorite: colorIndex === 0,
      },
      {
        paintId: colorIndex * 10 + 2,
        brand: 'Vallejo',
        category: 'Model Color',
        name: `Second ${colorIndex}`,
        hexCode,
        isDiscontinued: false,
        deltaE: 2.5,
        confidence: 88,
        matchQuality: 'GoodMatch',
        inExistences: false,
        isFavorite: false,
      },
    ],
  }));

const renderWheel = (locale: 'en' | 'es' = 'en') => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderWithIntl(
    <QueryClientProvider client={client}>
      <ColorWheelView />
    </QueryClientProvider>,
    locale,
  );
};

describe('ColorWheelView', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    replace.mockReset();
    vi.mocked(toast.success).mockReset();
    vi.mocked(toast.error).mockReset();
    searchParams.current = new URLSearchParams();
  });

  it('starts from the default color and complementary harmony, loads matches, lets the user pick alternatives and start a project', async () => {
    const post = vi.spyOn(apiClient, 'post').mockImplementation(async (_url, body) => ({
      data: makeMatches((body as { colors: string[] }).colors),
    }));

    renderWheel();

    expect(screen.getByTestId('switch-color-wheel')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('wheel-base-hex')).toHaveTextContent(DEFAULT_WHEEL_HEX);
    expect(screen.getByTestId('wheel-harmony-complementary')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('wheel-harmony-hint')).toHaveTextContent(/opposite colors/i);

    await waitFor(() => expect(post).toHaveBeenCalledWith(
      '/paints/match-colors',
      expect.objectContaining({ ownedOnly: false, take: 3 }),
      expect.anything(),
    ));

    // Closest paint is selected by default for each color -> IDs 1 and 11.
    await screen.findByTestId('wheel-palette-groups');
    expect(screen.getByTestId('wheel-new-project')).toHaveAttribute('href', '/projects/new?paints=1,11');
    expect(screen.getAllByTestId('wheel-match-confidence')[0]).toHaveTextContent('95% match');
    expect(screen.getAllByTestId('owned-mark')).toHaveLength(1);
    expect(screen.getAllByTestId('favorite-mark')).toHaveLength(1);

    // Selecting the second paint for the first color updates the project link.
    const radios = screen.getAllByTestId('wheel-match-select');
    await userEvent.click(radios[1]);
    expect(screen.getByTestId('wheel-new-project')).toHaveAttribute('href', '/projects/new?paints=2,11');

    // Clicking a row opens PaintDetailDialog.
    await userEvent.click(screen.getAllByTestId('wheel-match-open')[0]);
    expect(screen.getByTestId('detail-open')).toHaveTextContent('1');
  });

  it('reads hex and harmony from the address and deduplicates repeated paint IDs in the project link', async () => {
    searchParams.current = new URLSearchParams('hex=9a1115&harmony=triadic');
    vi.spyOn(apiClient, 'post').mockImplementation(async (_url, body) => ({
      data: (body as { colors: string[] }).colors.map((hexCode, index) => ({
        hexCode,
        matches: [{
          // Repeat paintId 42 across two colors to verify deduplication.
          paintId: index < 2 ? 42 : 99,
          brand: 'Citadel',
          category: 'Base',
          name: `Paint ${index}`,
          hexCode,
          isDiscontinued: false,
          deltaE: 1,
          confidence: 94,
          matchQuality: 'ExcellentMatch',
        }],
      })),
    }));

    renderWheel();

    expect(screen.getByTestId('wheel-base-hex')).toHaveTextContent('#9A1115');
    expect(screen.getByTestId('wheel-harmony-triadic')).toHaveAttribute('aria-pressed', 'true');
    expect(await screen.findAllByTestId('wheel-palette-group')).toHaveLength(3);
    expect(screen.getByTestId('wheel-new-project')).toHaveAttribute('href', '/projects/new?paints=42,99');
  });

  it('validates typed hex on Enter/blur, rejects bad codes without changing color, and supports choosing a paint', async () => {
    vi.spyOn(apiClient, 'post').mockResolvedValue({ data: [] });
    renderWheel();

    const hexInput = screen.getByTestId('wheel-hex-input');
    await userEvent.clear(hexInput);
    await userEvent.type(hexInput, 'xyz{Enter}');

    expect(screen.getByTestId('wheel-hex-error')).toBeInTheDocument();
    expect(screen.getByTestId('wheel-base-hex')).toHaveTextContent(DEFAULT_WHEEL_HEX);
    expect(replace).not.toHaveBeenCalled();

    await userEvent.clear(hexInput);
    await userEvent.type(hexInput, '114488{Enter}');
    expect(screen.queryByTestId('wheel-hex-error')).not.toBeInTheDocument();
    expect(screen.getByTestId('wheel-base-hex')).toHaveTextContent('#114488');
    expect(replace).toHaveBeenCalledWith('/match/wheel?hex=114488&harmony=complementary', { scroll: false });

    // Choose a paint: clear paint is rejected with a message; colored paint sets hex and shows its name.
    await userEvent.click(screen.getByTestId('wheel-choose-paint'));
    await userEvent.click(screen.getByTestId('mock-pick-11'));
    expect(screen.getByTestId('wheel-picker-no-color')).toBeInTheDocument();
    expect(screen.getByTestId('wheel-base-hex')).toHaveTextContent('#114488');

    await userEvent.click(screen.getByTestId('mock-pick-10'));
    expect(screen.getByTestId('wheel-base-hex')).toHaveTextContent('#9A1115');
    expect(screen.getByTestId('wheel-base-paint-name')).toHaveTextContent('Mephiston Red');

    // Changing color via native color picker clears the paint name.
    fireEvent.change(screen.getByTestId('wheel-color-picker'), { target: { value: '#2266aa' } });
    expect(screen.queryByTestId('wheel-base-paint-name')).not.toBeInTheDocument();
    expect(screen.getByTestId('wheel-base-hex')).toHaveTextContent('#2266AA');
  });

  it('supports keyboard hue/saturation on the wheel slider and hides extra markers for shades', async () => {
    searchParams.current = new URLSearchParams('hex=FF0000&harmony=complementary');
    vi.spyOn(apiClient, 'post').mockResolvedValue({ data: [] });
    renderWheel();

    const slider = screen.getByTestId('wheel-base-marker');
    expect(slider).toHaveAttribute('role', 'slider');
    expect(slider).toHaveAttribute('aria-valuetext', expect.stringContaining('#FF0000'));
    expect(screen.getByTestId('wheel-marker-1')).toBeInTheDocument();

    // Right turns 1 degree, Shift+Right turns 10 degrees.
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(slider).toHaveAttribute('aria-valuenow', '1');
    fireEvent.keyDown(slider, { key: 'ArrowRight', shiftKey: true });
    expect(slider).toHaveAttribute('aria-valuenow', '11');
    fireEvent.keyDown(slider, { key: 'ArrowLeft' });
    expect(slider).toHaveAttribute('aria-valuenow', '10');
    fireEvent.keyDown(slider, { key: 'ArrowDown' });
    expect(slider).toHaveAttribute('aria-valuetext', expect.stringContaining('95%'));
    fireEvent.keyUp(slider, { key: 'ArrowDown' });
    expect(replace).toHaveBeenCalled();

    // Switching to Shades keeps only the base marker on the wheel and renders 5 palette swatches.
    await userEvent.click(screen.getByTestId('wheel-harmony-shades'));
    expect(screen.queryByTestId('wheel-marker-1')).not.toBeInTheDocument();
    expect(screen.getAllByTestId(/wheel-palette-swatch-/)).toHaveLength(5);

    // Adjusting the brightness slider updates the percent display and commits on blur.
    const brightness = screen.getByTestId('wheel-brightness-slider');
    fireEvent.change(brightness, { target: { value: '50' } });
    expect(screen.getByTestId('wheel-brightness-value')).toHaveTextContent('50%');
    fireEvent.blur(brightness);
    expect(replace).toHaveBeenLastCalledWith(expect.stringContaining('harmony=shades'), { scroll: false });
  });

  it('drags a harmony marker to turn the whole palette and updates the URL only when the drag ends', () => {
    searchParams.current = new URLSearchParams('hex=FF0000&harmony=complementary');
    vi.spyOn(apiClient, 'post').mockResolvedValue({ data: [] });
    renderWheel();

    const wheel = screen.getByTestId('wheel-surface');
    vi.spyOn(wheel, 'getBoundingClientRect').mockReturnValue({
      left: 0, top: 0, width: 200, height: 200, right: 200, bottom: 200, x: 0, y: 0, toJSON: () => ({}),
    });

    // Drag the complementary marker (offset 180) to the right (90 deg) -> base angle becomes 270 deg.
    const complementMarker = screen.getByTestId('wheel-marker-1');
    fireEvent.pointerDown(complementMarker, { clientX: 200, clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(wheel, { clientX: 200, clientY: 100, pointerId: 1 });
    expect(replace).not.toHaveBeenCalled();

    const expectedHex = wheelHex({ angle: 270, saturation: 1, value: 1 });
    expect(screen.getByTestId('wheel-base-hex')).toHaveTextContent(expectedHex);

    fireEvent.pointerUp(wheel, { clientX: 200, clientY: 100, pointerId: 1 });
    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith(
      `/match/wheel?hex=${expectedHex.slice(1)}&harmony=complementary`,
      { scroll: false },
    );
  });

  it('copies a palette swatch hex to the clipboard with a toast, and handles owned-only empty and load errors', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    const palette = harmonyColors(wheelOfHex(DEFAULT_WHEEL_HEX)!, 'complementary');
    let ownedEmpty = false;
    const post = vi.spyOn(apiClient, 'post').mockImplementation(async (_url, body) => {
      const payload = body as { colors: string[]; ownedOnly: boolean };
      if (ownedEmpty && payload.ownedOnly) {
        return { data: payload.colors.map((hexCode) => ({ hexCode, matches: [] })) };
      }
      return { data: makeMatches(payload.colors) };
    });

    renderWheel();
    await screen.findByTestId('wheel-palette-groups');

    // Tapping a palette block copies its hex and shows a toast.
    await userEvent.click(screen.getByTestId('wheel-palette-swatch-0'));
    expect(writeText).toHaveBeenCalledWith(palette[0].hex);
    expect(toast.success).toHaveBeenCalledWith(`Copied ${palette[0].hex}.`);

    // Turn on "Only paints I own" with no matches -> empty state with "Show all paints" button.
    ownedEmpty = true;
    await userEvent.click(screen.getByTestId('wheel-owned-switch'));
    expect(await screen.findByTestId('wheel-owned-empty')).toBeInTheDocument();
    expect(screen.getByTestId('wheel-new-project')).toBeDisabled();

    await userEvent.click(screen.getByTestId('wheel-owned-show-all'));
    expect(await screen.findByTestId('wheel-palette-groups')).toBeInTheDocument();

    // Error state shows Try again.
    post.mockRejectedValueOnce(new Error('network'));
    await userEvent.click(screen.getByTestId('wheel-harmony-analogous'));
    expect(await screen.findByRole('button', { name: /try again/i })).toBeInTheDocument();
  });
});
