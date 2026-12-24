import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, AxiosHeaders } from 'axios';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import * as prepareImage from '@/lib/prepare-image';
import { renderWithIntl } from '@/test/render';
import en from '../../../../messages/en.json';
import { MAX_PROJECT_PHOTOS, projectDetailKey } from '../constants';
import type { Project, ProjectPhoto } from '../types';
import { ProjectPhotosSection } from './ProjectPhotosSection';

const push = vi.fn();
const replace = vi.fn();
const back = vi.fn();
let currentQuery = '';

vi.mock('next-auth/react', () => ({ getSession: vi.fn() }));
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(currentQuery) }));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a>,
  useRouter: () => ({ push, replace, back }),
}));
vi.mock('@/features/paints/components/PaintDetailDialog', () => ({
  PaintDetailDialog: () => null,
  marksOf: () => undefined,
}));

const makePhoto = (id: number, colorsCount = 0): ProjectPhoto => ({
  id,
  width: 1200,
  height: 900,
  createdAt: '2026-12-01T10:00:00Z',
  colors: Array.from({ length: colorsCount }, (_, i) => ({
    x: 0.2 + i * 0.1,
    y: 0.4,
    hexCode: '#9A1115',
    paint: null,
  })),
});

const makeProject = (photos: ProjectPhoto[] = []): Project => ({
  id: 7,
  name: 'Imperial Knight',
  notes: null,
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: null,
  steps: [],
  photos,
});

function renderSection(project: Project, client?: QueryClient) {
  const queryClient = client ?? new QueryClient({ defaultOptions: { queries: { retry: false } } });
  queryClient.setQueryData(projectDetailKey(project.id), project);
  const result = renderWithIntl(
    <QueryClientProvider client={queryClient}>
      <ProjectPhotosSection project={project} />
    </QueryClientProvider>,
  );
  return { ...result, queryClient };
}

describe('ProjectPhotosSection', () => {
  beforeEach(() => {
    currentQuery = '';
    push.mockReset();
    replace.mockReset();
    back.mockReset();
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:photo-url');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  });

  afterEach(() => vi.restoreAllMocks());

  it('shows the compact empty state with guidance when there are no photos', () => {
    renderSection(makeProject([]));
    expect(screen.getByTestId('project-photos-empty')).toHaveTextContent(
      'Add a photo, tap a color on it and find the paint.',
    );
    expect(screen.getByTestId('add-project-photo')).toBeInTheDocument();
  });

  it('shows plain error when a non-photo file is selected', async () => {
    renderSection(makeProject([]));
    const input = screen.getByTestId('project-photo-file');
    const badFile = new File(['hello'], 'notes.txt', { type: 'text/plain' });

    fireEvent.change(input, { target: { files: [badFile] } });

    expect(await screen.findByTestId('project-photo-error')).toHaveTextContent(
      'That file is not a JPEG, PNG or WebP photo.',
    );
  });

  it('shows a spinner over a local preview while uploading and maps 429 / 503 errors cleanly', async () => {
    const prepared = new File(['jpg'], 'photo.jpg', { type: 'image/jpeg' });
    vi.spyOn(prepareImage, 'preparePhoto').mockResolvedValue(prepared);

    let rejectPost!: (err: unknown) => void;
    vi.spyOn(apiClient, 'post').mockImplementation(
      () => new Promise((_, reject) => { rejectPost = reject; }),
    );

    renderSection(makeProject([]));
    const input = screen.getByTestId('project-photo-file');
    fireEvent.change(input, { target: { files: [new File(['raw'], 'pic.jpg', { type: 'image/jpeg' })] } });

    expect(await screen.findByTestId('photo-uploading-tile')).toBeInTheDocument();

    rejectPost(
      new AxiosError(
        'rate limited',
        undefined,
        undefined,
        undefined,
        { status: 429, statusText: '', headers: {}, config: { headers: new AxiosHeaders() }, data: {} },
      ),
    );

    expect(await screen.findByTestId('project-photo-error')).toHaveTextContent(
      'Too many uploads in a short time. Wait a moment and try again.',
    );
    expect(screen.queryByTestId('photo-uploading-tile')).not.toBeInTheDocument();
  });

  it('hides the add tile and explains the maximum when the project already has 6 photos', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: new Blob(['webp'], { type: 'image/webp' }) });
    const sixPhotos = Array.from({ length: MAX_PROJECT_PHOTOS }, (_, i) => makePhoto(i + 1, i === 0 ? 2 : 0));

    renderSection(makeProject(sixPhotos));

    expect(screen.getAllByTestId('project-photo-thumb')).toHaveLength(MAX_PROJECT_PHOTOS);
    expect(screen.getByTestId('photo-thumb-colors')).toHaveTextContent('2');
    expect(screen.queryByTestId('add-project-photo')).not.toBeInTheDocument();
    expect(screen.getByTestId('project-photos-max')).toHaveTextContent(
      'You have 6 photos, which is the maximum for a project.',
    );
  });

  it('pushes ?photo=id when opening a thumbnail and restores focus when the dialog closes', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: new Blob(['webp'], { type: 'image/webp' }) });
    const project = makeProject([makePhoto(42, 1)]);
    const { rerender, queryClient } = renderSection(project);

    const thumb = screen.getByTestId('project-photo-thumb');
    await userEvent.click(thumb);
    expect(push).toHaveBeenCalledWith('/projects/7?photo=42', { scroll: false });

    // Simulate route updating to ?photo=42, then closing back to /projects/7.
    currentQuery = 'photo=42';
    rerender(
      <NextIntlClientProvider locale="en" messages={en}>
        <QueryClientProvider client={queryClient}>
          <ProjectPhotosSection project={project} />
        </QueryClientProvider>
      </NextIntlClientProvider>,
    );
    expect(await screen.findByTestId('project-photo-dialog')).toBeInTheDocument();

    await userEvent.click(screen.getByTestId('close-photo-dialog'));
    expect(back).toHaveBeenCalledTimes(1);
    expect(replace).not.toHaveBeenCalled();

    currentQuery = '';
    rerender(
      <NextIntlClientProvider locale="en" messages={en}>
        <QueryClientProvider client={queryClient}>
          <ProjectPhotosSection project={project} />
        </QueryClientProvider>
      </NextIntlClientProvider>,
    );

    await waitFor(() => expect(screen.getByTestId('project-photo-thumb')).toHaveFocus());
  });

  it('goes to the project when a photo opened from its address is closed', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: new Blob(['webp'], { type: 'image/webp' }) });
    currentQuery = 'photo=42';
    renderSection(makeProject([makePhoto(42, 1)]));

    await userEvent.click(await screen.findByTestId('close-photo-dialog'));

    expect(replace).toHaveBeenCalledWith('/projects/7', { scroll: false });
    expect(back).not.toHaveBeenCalled();
  });
});
