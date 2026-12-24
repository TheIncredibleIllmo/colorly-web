import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { renderWithIntl } from '@/test/render';
import { ProjectsView } from './ProjectsView';

vi.mock('next-auth/react', () => ({ getSession: vi.fn() }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a>,
}));

const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();

const renderView = () =>
  renderWithIntl(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ProjectsView />
    </QueryClientProvider>,
  );

describe('ProjectsView', () => {
  afterEach(() => vi.restoreAllMocks());

  it('shows the Recipes | Projects switch, caps swatches at 8 with +N overflow, and shows step progress', async () => {
    const swatches = ['#111111', '#222222', '#333333', '#444444', '#555555', '#666666', '#777777', '#888888', '#999999', '#AAAAAA', '#BBBBBB'];
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: {
        total: 1,
        items: [{ id: 12, name: 'Ultramarines Squad', notes: null, createdAt: hourAgo, updatedAt: null, stepCount: 7, doneCount: 3, swatches }],
      },
    });

    renderView();

    expect(screen.getByTestId('switch-projects')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('switch-recipes')).toHaveAttribute('href', '/recipes');
    expect(await screen.findByText('Ultramarines Squad')).toBeInTheDocument();
    expect(screen.getByTestId('project-steps-summary')).toHaveTextContent('3 of 7 steps done');
    expect(screen.getByTestId('project-swatches-overflow')).toHaveTextContent('+3');
    expect(screen.getByTestId('project-swatches').querySelectorAll('span[style]')).toHaveLength(8);
  });

  it('shows an empty state with a link to create the first project', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: { total: 0, items: [] } });
    renderView();

    expect(await screen.findByTestId('projects-empty')).toBeInTheDocument();
    expect(screen.getByTestId('create-first-project')).toHaveAttribute('href', '/projects/new');
  });

  it('loads the next page when Load more is pressed', async () => {
    const get = vi.spyOn(apiClient, 'get')
      .mockResolvedValueOnce({
        data: {
          total: 2,
          items: [{ id: 1, name: 'First', notes: null, createdAt: hourAgo, updatedAt: null, stepCount: 2, doneCount: 1, swatches: [] }],
        },
      })
      .mockResolvedValueOnce({
        data: {
          total: 2,
          items: [{ id: 2, name: 'Second', notes: null, createdAt: hourAgo, updatedAt: null, stepCount: 1, doneCount: 0, swatches: [] }],
        },
      });

    renderView();

    expect(await screen.findByText('First')).toBeInTheDocument();
    await userEvent.click(screen.getByTestId('projects-load-more'));
    expect(await screen.findByText('Second')).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith('/projects', expect.objectContaining({ params: { skip: 1, take: 20 } }));
  });

  it('deletes a project only after confirmation', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: {
        total: 1,
        items: [{ id: 5, name: 'Dreadnought', notes: null, createdAt: hourAgo, updatedAt: null, stepCount: 1, doneCount: 0, swatches: [] }],
      },
    });
    const del = vi.spyOn(apiClient, 'delete').mockResolvedValue({ data: null });

    renderView();

    await userEvent.click(await screen.findByRole('button', { name: 'Delete “Dreadnought”' }));
    expect(del).not.toHaveBeenCalled();
    await userEvent.click(await screen.findByTestId('confirm-delete-card'));
    await waitFor(() => expect(del).toHaveBeenCalledWith('/projects/5'));
  });

  it('loads and displays a cover photo when coverPhotoId is present, and omits it when null', async () => {
    const createUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:cover-99');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const blob = new Blob(['webp'], { type: 'image/webp' });
    const get = vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/projects') {
        return {
          data: {
            total: 2,
            items: [
              { id: 10, name: 'With Cover', notes: null, createdAt: hourAgo, updatedAt: null, stepCount: 1, doneCount: 0, swatches: [], coverPhotoId: 99 },
              { id: 11, name: 'No Cover', notes: null, createdAt: hourAgo, updatedAt: null, stepCount: 1, doneCount: 0, swatches: [], coverPhotoId: null },
            ],
          },
        };
      }
      return { data: blob };
    });

    renderView();

    expect(await screen.findByText('With Cover')).toBeInTheDocument();
    expect(screen.getByText('No Cover')).toBeInTheDocument();
    expect(screen.getAllByTestId('project-cover')).toHaveLength(1);
    await waitFor(() => expect(screen.getByTestId('project-cover-image')).toHaveAttribute('src', 'blob:cover-99'));
    expect(get).toHaveBeenCalledWith('/projects/10/photos/99/sm', expect.objectContaining({ responseType: 'blob' }));
    expect(createUrl).toHaveBeenCalledTimes(1);
  });
});
