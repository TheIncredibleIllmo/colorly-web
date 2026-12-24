import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { renderWithIntl } from '@/test/render';
import { MAX_PHOTO_COLORS, MAX_PROJECT_STEPS, projectDetailKey } from '../constants';
import type { Project, ProjectPhotoColor } from '../types';
import { ProjectPhotoDialog } from './ProjectPhotoDialog';

const toastSuccess = vi.hoisted(() => vi.fn());
const toastError = vi.hoisted(() => vi.fn());

vi.mock('next-auth/react', () => ({ getSession: vi.fn() }));
vi.mock('sonner', () => ({ toast: { success: toastSuccess, error: toastError } }));
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a>,
}));
vi.mock('@/features/paints/components/PaintDetailDialog', () => ({
  PaintDetailDialog: ({ paintId }: { paintId?: number }) =>
    paintId === undefined ? null : <div data-testid="paint-detail-opened">{paintId}</div>,
  marksOf: () => undefined,
}));

const sampleMatches = [
  {
    paintId: 201,
    brand: 'Citadel',
    category: 'Base',
    name: 'Mephiston Red',
    hexCode: '#9A1115',
    isDiscontinued: false,
    deltaE: 1.5,
    confidence: 96,
    matchQuality: 'ExcellentMatch',
    isFavorite: true,
    inExistences: true,
  },
  {
    paintId: 202,
    brand: 'Vallejo',
    category: 'Model Color',
    name: 'Vermilion',
    hexCode: '#B42025',
    isDiscontinued: false,
    deltaE: 3.1,
    confidence: 89,
    matchQuality: 'GoodMatch',
    isFavorite: false,
    inExistences: false,
  },
];

const makeProject = (colors: ProjectPhotoColor[] = [], stepCount = 0): Project => ({
  id: 7,
  name: 'Blood Angel',
  notes: null,
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: null,
  steps: Array.from({ length: stepCount }, () => ({
    stage: 'Basecoat',
    note: null,
    isDone: false,
    paints: [{ paintId: 50, name: 'Primer Black', nameEs: null, brand: 'Vallejo', brandCode: '70.950', hexCode: '#111111', inExistences: true }],
    recipeId: null,
    recipeName: null,
  })),
  photos: [
    {
      id: 42,
      width: 1200,
      height: 900,
      createdAt: '2026-12-01T10:00:00Z',
      colors,
    },
  ],
});

function renderDialog(project: Project, onClose = vi.fn()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(projectDetailKey(project.id), project);
  const view = renderWithIntl(
    <QueryClientProvider client={client}>
      <ProjectPhotoDialog
        project={project}
        photo={project.photos[0] ?? null}
        photoIndex={0}
        onClose={onClose}
      />
    </QueryClientProvider>,
  );
  return { ...view, client, onClose };
}

/** jsdom has no canvas: every pixel of the photo is this gray. */
function stubPhotoPixels() {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage: vi.fn(),
    clearRect: vi.fn(),
    getImageData: (_x: number, _y: number, width: number, height: number) => ({ data: new Uint8ClampedArray(width * height * 4).fill(128) }),
  } as unknown as CanvasRenderingContext2D & ImageBitmapRenderingContext);
}

describe('ProjectPhotoDialog', () => {
  beforeEach(() => {
    toastSuccess.mockReset();
    toastError.mockReset();
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:lg-photo');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  });

  afterEach(() => vi.restoreAllMocks());

  it('selects a pin with Enter instead of keeping a new color', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: new Blob(['webp'], { type: 'image/webp' }) });
    vi.spyOn(apiClient, 'post').mockResolvedValue({ data: [{ hexCode: '#9A1115', matches: sampleMatches }] });
    const put = vi.spyOn(apiClient, 'put');
    renderDialog(makeProject([{ x: 0.3, y: 0.4, hexCode: '#9A1115', paint: null }]));

    (await screen.findByTestId('photo-pin')).focus();
    await userEvent.keyboard('{Enter}');

    expect(screen.getByTestId('photo-pin')).toHaveAttribute('aria-pressed', 'true');
    expect(put).not.toHaveBeenCalled();
  });

  it('supports keyboard arrow movement, announces the hex in aria-live, and saves on Enter', async () => {
    stubPhotoPixels();
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: new Blob(['webp'], { type: 'image/webp' }) });
    vi.spyOn(apiClient, 'post').mockResolvedValue({ data: [{ hexCode: '#808080', matches: sampleMatches }] });
    const put = vi.spyOn(apiClient, 'put').mockResolvedValue({ data: makeProject([{ x: 0.51, y: 0.5, hexCode: '#808080', paint: null }]) });

    renderDialog(makeProject([]));

    const stage = await screen.findByTestId('photo-color-stage');
    stage.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByTestId('photo-live-hex')).toBeEmptyDOMElement(); // the photo is not drawn yet

    fireEvent.load(screen.getByTestId('photo-stage-image'));
    await userEvent.keyboard('{ArrowRight}');

    expect(screen.getByTestId('photo-live-hex')).toHaveTextContent('Selected color #808080');
    expect(screen.getByTestId('open-in-color-wheel')).toHaveAttribute('href', '/match/wheel?hex=808080');

    await userEvent.keyboard('{Enter}');
    await waitFor(() =>
      expect(put).toHaveBeenCalledWith(
        '/projects/7/photos/42/colors',
        expect.objectContaining({
          colors: [expect.objectContaining({ hexCode: '#808080', paintId: null })],
        }),
      ),
    );
  });

  it('selects a kept pin, loads closest paints, opens PaintDetailDialog, and replaces the paint on Use this paint', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: new Blob(['webp'], { type: 'image/webp' }) });
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: [{ hexCode: '#9A1115', matches: sampleMatches }],
    });
    const put = vi.spyOn(apiClient, 'put').mockResolvedValue({
      data: makeProject([
        {
          x: 0.3,
          y: 0.4,
          hexCode: '#9A1115',
          paint: { paintId: 201, name: 'Mephiston Red', nameEs: null, brand: 'Citadel', brandCode: null, hexCode: '#9A1115', inExistences: true },
        },
      ]),
    });

    const project = makeProject([{ x: 0.3, y: 0.4, hexCode: '#9A1115', paint: null }]);
    renderDialog(project);

    const pin = await screen.findByTestId('photo-pin');
    await userEvent.click(pin);

    expect(await screen.findByText('Mephiston Red')).toBeInTheDocument();
    expect(screen.getAllByTestId('photo-match-confidence')[0]).toHaveTextContent('96% match');

    // Pressing the paint name opens PaintDetailDialog.
    await userEvent.click(screen.getAllByTestId('photo-match-paint-name')[0]);
    expect(screen.getByTestId('paint-detail-opened')).toHaveTextContent('201');

    // Toggling "Only paints I own" re-queries match-colors with ownedOnly: true.
    await userEvent.click(screen.getByTestId('photo-owned-only'));
    await waitFor(() =>
      expect(post).toHaveBeenCalledWith(
        '/paints/match-colors',
        expect.objectContaining({ colors: ['#9A1115'], ownedOnly: true, take: 5 }),
        expect.anything(),
      ),
    );

    // Clicking "Use this paint" updates the selected color instead of adding a second color.
    await userEvent.click(screen.getAllByTestId('use-this-paint')[0]);
    await waitFor(() =>
      expect(put).toHaveBeenCalledWith('/projects/7/photos/42/colors', {
        colors: [{ x: 0.3, y: 0.4, hexCode: '#9A1115', paintId: 201 }],
      }),
    );
  });

  it('adds a kept paint to project steps via PUT /projects/{id} and hides the action at MAX_PROJECT_STEPS or without paint', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: new Blob(['webp'], { type: 'image/webp' }) });
    const put = vi.spyOn(apiClient, 'put').mockResolvedValue({
      data: makeProject([], 2),
    });

    const project = makeProject(
      [
        {
          x: 0.2,
          y: 0.2,
          hexCode: '#9A1115',
          paint: { paintId: 201, name: 'Mephiston Red', nameEs: null, brand: 'Citadel', brandCode: '21-03', hexCode: '#9A1115', inExistences: true },
        },
        { x: 0.7, y: 0.7, hexCode: '#223344', paint: null },
      ],
      1,
    );
    renderDialog(project);

    // Only the color with a paint gets "Add to steps".
    const addButtons = await screen.findAllByTestId('photo-color-add-to-steps');
    expect(addButtons).toHaveLength(1);

    await userEvent.click(addButtons[0]);
    await userEvent.click(await screen.findByTestId('add-step-stage-Highlight'));

    await waitFor(() =>
      expect(put).toHaveBeenCalledWith(
        '/projects/7',
        expect.objectContaining({
          steps: [
            expect.objectContaining({ stage: 'Basecoat', paintIds: [50] }),
            { stage: 'Highlight', paintIds: [201], recipeId: null, note: null, isDone: false },
          ],
        }),
      ),
    );
    expect(toastSuccess).toHaveBeenCalledWith('Added to project steps.');
  });

  it('disables Keep color at 12 colors and hides Add to steps at MAX_PROJECT_STEPS', async () => {
    stubPhotoPixels();
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: new Blob(['webp'], { type: 'image/webp' }) });
    vi.spyOn(apiClient, 'post').mockResolvedValue({ data: [{ hexCode: '#808080', matches: sampleMatches }] });

    const twelveColors: ProjectPhotoColor[] = Array.from({ length: MAX_PHOTO_COLORS }, (_, i) => ({
      x: 0.05 + i * 0.07,
      y: 0.5,
      hexCode: '#9A1115',
      paint: { paintId: 201, name: 'Mephiston Red', nameEs: null, brand: 'Citadel', brandCode: null, hexCode: '#9A1115', inExistences: true },
    }));

    renderDialog(makeProject(twelveColors, MAX_PROJECT_STEPS));

    expect(screen.queryByTestId('photo-color-add-to-steps')).not.toBeInTheDocument();

    const stage = await screen.findByTestId('photo-color-stage');
    stage.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByTestId('photo-live-hex')).toBeEmptyDOMElement(); // the photo is not drawn yet

    fireEvent.load(screen.getByTestId('photo-stage-image'));
    await userEvent.keyboard('{ArrowRight}');

    expect(screen.getByTestId('keep-photo-color')).toBeDisabled();
    expect(screen.getByTestId('photo-colors-limit')).toHaveTextContent(
      'A photo can have at most 12 colors. Remove one to add another.',
    );
  });

  it('confirms photo deletion noting its colors go too, deletes, and closes the dialog', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: new Blob(['webp'], { type: 'image/webp' }) });
    const del = vi.spyOn(apiClient, 'delete').mockResolvedValue({ data: null });
    const onClose = vi.fn();

    renderDialog(makeProject([{ x: 0.2, y: 0.2, hexCode: '#9A1115', paint: null }]), onClose);

    await userEvent.click(screen.getByTestId('delete-photo'));
    expect(await screen.findByText(/colors saved on it will be removed/i)).toBeInTheDocument();
    expect(del).not.toHaveBeenCalled();

    await userEvent.click(screen.getByTestId('confirm-delete-photo'));
    await waitFor(() => expect(del).toHaveBeenCalledWith('/projects/7/photos/42'));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it('shows LoadError with retry when the large photo fails to load', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(new Error('failed'));
    renderDialog(makeProject([]));

    expect(await screen.findByTestId('photo-dialog-error')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('applies safe-area insets to the header, stage and scrolling panel, keeps the close button 40px, and closes via button or Escape', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: new Blob(['webp'], { type: 'image/webp' }) });
    const onClose = vi.fn();
    renderDialog(makeProject([]), onClose);

    const dialog = await screen.findByTestId('project-photo-dialog');
    expect(dialog).toHaveClass('inset-0', 'top-0', 'left-0', 'max-h-dvh', 'overflow-hidden');

    const header = screen.getByTestId('project-photo-dialog-header');
    expect(header).toHaveClass(
      'pt-[calc(env(safe-area-inset-top)+0.5rem)]',
      'pr-[calc(env(safe-area-inset-right)+0.75rem)]',
      'pl-[calc(env(safe-area-inset-left)+0.75rem)]',
    );

    const stage = screen.getByTestId('project-photo-dialog-stage');
    expect(stage).toHaveClass('pr-[env(safe-area-inset-right)]', 'pl-[env(safe-area-inset-left)]');

    const panel = screen.getByTestId('project-photo-dialog-panel');
    expect(panel).toHaveClass(
      'pr-[env(safe-area-inset-right)]',
      'pb-[env(safe-area-inset-bottom)]',
      'pl-[env(safe-area-inset-left)]',
    );

    const closeButton = screen.getByTestId('close-photo-dialog');
    expect(closeButton).toHaveClass('size-10');
    expect(closeButton).not.toHaveClass('size-8');
    expect(screen.getByTestId('delete-photo')).toHaveClass('min-h-10', 'min-w-10');

    await userEvent.click(closeButton);
    expect(onClose).toHaveBeenCalledTimes(1);

    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
