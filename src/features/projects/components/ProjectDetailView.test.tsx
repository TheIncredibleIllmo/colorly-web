import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { renderWithIntl } from '@/test/render';
import { projectDetailKey } from '../constants';
import type { Project } from '../types';
import { ProjectDetailView } from './ProjectDetailView';

const push = vi.fn();
const toastError = vi.hoisted(() => vi.fn());

vi.mock('next-auth/react', () => ({ getSession: vi.fn() }));
vi.mock('sonner', () => ({ toast: { error: toastError } }));
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a>,
  useRouter: () => ({ push }),
}));
vi.mock('@/features/paints/components/PaintDetailDialog', () => ({
  PaintDetailDialog: ({ paintId }: { paintId?: number }) => (paintId === undefined ? null : <div data-testid="paint-dialog-open">{paintId}</div>),
}));

const sampleProject = (): Project => ({
  id: 7,
  name: 'Imperial Knight',
  notes: 'Sub-assemblies first',
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: null,
  steps: [
    {
      stage: 'Basecoat',
      note: 'Two coats',
      isDone: false,
      paintId: 101,
      paintName: 'Mephiston Red',
      paintNameEs: null,
      paintBrand: 'Citadel',
      paintCode: '21-03',
      paintHex: '#9A1115',
      inExistences: false,
      recipeId: null,
      recipeName: null,
    },
    {
      stage: 'Layer',
      note: null,
      isDone: false,
      paintId: null,
      paintName: null,
      paintNameEs: null,
      paintBrand: null,
      paintCode: null,
      paintHex: null,
      inExistences: false,
      recipeId: 33,
      recipeName: 'Gold NMM',
    },
    {
      stage: 'Detail',
      note: 'Deleted paint step',
      isDone: true,
      paintId: 999,
      paintName: null,
      paintNameEs: null,
      paintBrand: null,
      paintCode: null,
      paintHex: null,
      inExistences: false,
      recipeId: null,
      recipeName: null,
    },
  ],
});

const renderDetail = (data: Project = sampleProject()) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(projectDetailKey(data.id), data);
  vi.spyOn(apiClient, 'get').mockResolvedValue({ data });
  renderWithIntl(
    <QueryClientProvider client={client}>
      <ProjectDetailView projectId={data.id} />
    </QueryClientProvider>,
  );
  return { client };
};

describe('ProjectDetailView', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    push.mockReset();
    toastError.mockReset();
  });

  it('opens PaintDetailDialog for a paint step, links a recipe step, marks unowned paints, and flags gone items', async () => {
    renderDetail();

    expect(screen.getByTestId('step-paint-missing')).toHaveTextContent("You don't have it");
    expect(screen.getByTestId('step-recipe-link')).toHaveAttribute('href', '/recipes/33');
    expect(screen.getByTestId('step-unavailable')).toHaveTextContent('No longer available');

    await userEvent.click(screen.getByTestId('step-paint-button'));
    expect(screen.getByTestId('paint-dialog-open')).toHaveTextContent('101');
  });

  it('rolls back an optimistic checkbox tick with a toast when PUT fails', async () => {
    let rejectPut!: (reason?: unknown) => void;
    vi.spyOn(apiClient, 'put').mockImplementation(
      () => new Promise((_, reject) => { rejectPut = reject; }),
    );

    renderDetail();
    const checkboxes = screen.getAllByTestId('step-checkbox');
    expect(checkboxes[0]).not.toBeChecked();

    await userEvent.click(checkboxes[0]);
    // Immediately checked optimistically before the request finishes.
    expect(checkboxes[0]).toBeChecked();

    rejectPut(new Error('network error'));

    await waitFor(() => expect(checkboxes[0]).not.toBeChecked());
    expect(toastError).toHaveBeenCalledWith('That did not save. Try again.');
  });

  it('preserves both ticks when two steps are ticked rapidly before the first PUT returns', async () => {
    const resolvers: Array<(value: { data: Project }) => void> = [];
    const sentPayloads: Array<{ steps: Array<{ isDone: boolean }> }> = [];

    vi.spyOn(apiClient, 'put').mockImplementation((_url, body) => {
      sentPayloads.push(body as { steps: Array<{ isDone: boolean }> });
      return new Promise((resolve) => {
        resolvers.push(resolve as (value: { data: Project }) => void);
      });
    });

    const initial = sampleProject();
    renderDetail(initial);
    const checkboxes = screen.getAllByTestId('step-checkbox');

    await userEvent.click(checkboxes[0]);
    // Tick step 2 while PUT #1 is still in flight.
    await userEvent.click(checkboxes[1]);

    expect(checkboxes[0]).toBeChecked();
    expect(checkboxes[1]).toBeChecked();

    // First PUT finishes with only step 0 done: UI must keep step 1 checked and send PUT #2 with both done.
    await waitFor(() => expect(resolvers).toHaveLength(1));
    const afterFirst: Project = {
      ...initial,
      steps: initial.steps.map((step, i) => (i === 0 ? { ...step, isDone: true } : step)),
    };
    resolvers[0]({ data: afterFirst });

    await waitFor(() => expect(resolvers).toHaveLength(2));
    expect(sentPayloads[1].steps.map((step) => step.isDone)).toEqual([true, true, true]);

    const afterSecond: Project = {
      ...initial,
      steps: initial.steps.map((step, i) => (i <= 1 ? { ...step, isDone: true } : step)),
    };
    resolvers[1]({ data: afterSecond });

    await waitFor(() => {
      expect(checkboxes[0]).toBeChecked();
      expect(checkboxes[1]).toBeChecked();
    });
  });

  it('deletes the project after confirmation and navigates back to the list', async () => {
    const del = vi.spyOn(apiClient, 'delete').mockResolvedValue({ data: null });
    renderDetail();

    await userEvent.click(screen.getByTestId('delete-project'));
    expect(del).not.toHaveBeenCalled();
    await userEvent.click(await screen.findByTestId('confirm-delete'));

    await waitFor(() => expect(del).toHaveBeenCalledWith('/projects/7'));
    await waitFor(() => expect(push).toHaveBeenCalledWith('/projects'));
  });
});
