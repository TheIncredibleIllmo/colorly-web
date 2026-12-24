import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import en from '../../../../messages/en.json';
import { PROJECTS_LIST_KEY, projectDetailKey } from '../constants';
import type { Project, ProjectPhotoColor } from '../types';
import {
  useAddProjectPhoto,
  useDeleteProjectPhoto,
  useProjectPhoto,
  useSavePhotoColors,
} from './useProjectPhotos';

const toastError = vi.hoisted(() => vi.fn());
vi.mock('sonner', () => ({ toast: { error: toastError } }));

const makeProject = (photos: Project['photos'] = []): Project => ({
  id: 7,
  name: 'Space Marine',
  notes: null,
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: null,
  steps: [],
  photos,
});

function createWrapper(client: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <NextIntlClientProvider locale="en" messages={en}>
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      </NextIntlClientProvider>
    );
  };
}

describe('useProjectPhotos hooks', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    toastError.mockReset();
  });

  it('fetches a project photo as a Blob with apiClient', async () => {
    const blob = new Blob(['webp-data'], { type: 'image/webp' });
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: blob });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const { result } = renderHook(() => useProjectPhoto(7, 42, 'sm'), { wrapper: createWrapper(client) });

    await waitFor(() => expect(result.current.data).toBe(blob));
    expect(get).toHaveBeenCalledWith(
      '/projects/7/photos/42/sm',
      expect.objectContaining({ responseType: 'blob' }),
    );
  });

  it('writes returned project into cache on upload and invalidates list when cover changes', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(projectDetailKey(7), makeProject([]));
    const invalidate = vi.spyOn(client, 'invalidateQueries');

    const updated = makeProject([
      { id: 10, width: 1200, height: 900, createdAt: '2026-12-02T10:00:00Z', colors: [] },
    ]);
    vi.spyOn(apiClient, 'post').mockResolvedValue({ data: updated });

    const { result } = renderHook(() => useAddProjectPhoto(7), { wrapper: createWrapper(client) });
    const file = new File(['jpg'], 'photo.jpg', { type: 'image/jpeg' });
    await act(async () => {
      await result.current.mutateAsync(file);
    });

    expect(client.getQueryData<Project>(projectDetailKey(7))).toEqual(updated);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: PROJECTS_LIST_KEY });
  });

  it('removes deleted photo from cache and refreshes list only when cover photo changed', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(
      projectDetailKey(7),
      makeProject([
        { id: 10, width: 1200, height: 900, createdAt: '2026-12-02T10:00:00Z', colors: [] },
        { id: 11, width: 1200, height: 900, createdAt: '2026-12-02T10:01:00Z', colors: [] },
      ]),
    );
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    vi.spyOn(apiClient, 'delete').mockResolvedValue({ data: null });

    const { result } = renderHook(() => useDeleteProjectPhoto(7), { wrapper: createWrapper(client) });

    // Deleting the second photo does not change the cover (id 10).
    await act(async () => {
      await result.current.mutateAsync(11);
    });
    expect(client.getQueryData<Project>(projectDetailKey(7))?.photos.map((p) => p.id)).toEqual([10]);
    expect(invalidate).not.toHaveBeenCalled();

    // Deleting the first (cover) photo invalidates the projects list.
    await act(async () => {
      await result.current.mutateAsync(10);
    });
    expect(client.getQueryData<Project>(projectDetailKey(7))?.photos).toEqual([]);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: PROJECTS_LIST_KEY });
  });

  it('serializes rapid color saves so two quick changes never overwrite each other and rolls back on error', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const initial = makeProject([
      { id: 10, width: 1200, height: 900, createdAt: '2026-12-02T10:00:00Z', colors: [] },
    ]);
    client.setQueryData(projectDetailKey(7), initial);

    const resolvers: Array<{ resolve: (value: { data: Project }) => void; reject: (err: unknown) => void }> = [];
    const sentBodies: Array<{ colors: unknown[] }> = [];
    vi.spyOn(apiClient, 'put').mockImplementation((_url, body) => {
      sentBodies.push(body as { colors: unknown[] });
      return new Promise((resolve, reject) => {
        resolvers.push({ resolve: resolve as (value: { data: Project }) => void, reject });
      });
    });

    const { result } = renderHook(() => useSavePhotoColors(7), { wrapper: createWrapper(client) });

    const color1: ProjectPhotoColor = { x: 0.2, y: 0.3, hexCode: '#AA1122', paint: null };
    const color2: ProjectPhotoColor = { x: 0.7, y: 0.8, hexCode: '#1122AA', paint: null };

    act(() => {
      result.current.save(10, [color1]);
      result.current.save(10, [color1, color2]);
    });

    expect(client.getQueryData<Project>(projectDetailKey(7))?.photos[0]?.colors).toEqual([color1, color2]);

    await waitFor(() => expect(resolvers).toHaveLength(1));
    const afterFirst = makeProject([
      { id: 10, width: 1200, height: 900, createdAt: '2026-12-02T10:00:00Z', colors: [color1] },
    ]);
    act(() => resolvers[0].resolve({ data: afterFirst }));

    // Cache keeps both colors while second save is still queued.
    await waitFor(() => expect(resolvers).toHaveLength(2));
    expect(sentBodies[1].colors).toHaveLength(2);

    // If the second save fails, it rolls back to the server-confirmed state from the first save.
    act(() => resolvers[1].reject(new Error('network')));

    await waitFor(() => {
      expect(client.getQueryData<Project>(projectDetailKey(7))?.photos[0]?.colors).toEqual([color1]);
    });
    expect(toastError).toHaveBeenCalledWith('Could not save the colors. Try again.');
  });
});
