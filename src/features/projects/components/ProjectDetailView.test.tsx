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
const replace = vi.fn();
const toastError = vi.hoisted(() => vi.fn());

vi.mock('next-auth/react', () => ({ getSession: vi.fn() }));
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }));
vi.mock('sonner', () => ({ toast: { error: toastError, success: vi.fn() } }));
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a>,
  useRouter: () => ({ push, replace }),
}));
vi.mock('@/features/paints/components/PaintDetailDialog', () => ({
  PaintDetailDialog: ({ paintId }: { paintId?: number }) => (paintId === undefined ? null : <div data-testid="paint-dialog-open">{paintId}</div>),
  marksOf: () => undefined,
}));

const sampleProject = (): Project => ({
  id: 7,
  name: 'Imperial Knight',
  notes: 'Sub-assemblies first',
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: null,
  photos: [],
  steps: [
    {
      stage: 'Basecoat',
      note: 'Two coats',
      isDone: false,
      paints: [
        {
          paintId: 101,
          name: 'Mephiston Red',
          nameEs: null,
          brand: 'Citadel',
          brandCode: '21-03',
          hexCode: '#9A1115',
          inExistences: false,
        },
        {
          paintId: 102,
          name: 'Chaos Black',
          nameEs: null,
          brand: 'Citadel',
          brandCode: '21-25',
          hexCode: '#111111',
          inExistences: true,
        },
      ],
      recipeId: null,
      recipeName: null,
    },
    {
      stage: 'Layer',
      note: null,
      isDone: false,
      paints: [],
      recipeId: 33,
      recipeName: 'Gold NMM',
    },
    {
      stage: 'Detail',
      note: 'Deleted paint step',
      isDone: true,
      paints: [
        {
          paintId: 999,
          name: null,
          nameEs: null,
          brand: null,
          brandCode: null,
          hexCode: null,
          inExistences: false,
        },
      ],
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

  it('lists every paint of a step with owned/missing marks, opens PaintDetailDialog on click, links recipes, and flags gone paints', async () => {
    renderDetail();

    const paintButtons = screen.getAllByTestId('step-paint-button');
    expect(paintButtons).toHaveLength(2);
    expect(paintButtons[0]).toHaveTextContent('Mephiston Red');
    expect(paintButtons[0]).toHaveTextContent('Citadel · 21-03');
    expect(paintButtons[1]).toHaveTextContent('Chaos Black');
    expect(screen.getByTestId('step-paint-missing')).toHaveTextContent("You don't have it");
    expect(screen.getByTestId('owned-mark')).toHaveTextContent('Owned');
    expect(screen.getByTestId('step-recipe-link')).toHaveAttribute('href', '/recipes/33');
    expect(screen.getByTestId('step-unavailable')).toHaveTextContent('No longer available');

    await userEvent.click(paintButtons[1]);
    expect(screen.getByTestId('paint-dialog-open')).toHaveTextContent('102');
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
    expect(checkboxes[0]).toBeChecked();

    rejectPut(new Error('network error'));

    await waitFor(() => expect(checkboxes[0]).not.toBeChecked());
    expect(toastError).toHaveBeenCalledWith('That did not save. Try again.');
  });

  it('preserves both ticks when two steps are ticked rapidly before the first PUT returns', async () => {
    const resolvers: Array<(value: { data: Project }) => void> = [];
    const sentPayloads: Array<{ steps: Array<{ isDone: boolean; paintIds?: number[] | null }> }> = [];

    vi.spyOn(apiClient, 'put').mockImplementation((_url, body) => {
      sentPayloads.push(body as { steps: Array<{ isDone: boolean; paintIds?: number[] | null }> });
      return new Promise((resolve) => {
        resolvers.push(resolve as (value: { data: Project }) => void);
      });
    });

    const initial = sampleProject();
    renderDetail(initial);
    const checkboxes = screen.getAllByTestId('step-checkbox');

    await userEvent.click(checkboxes[0]);
    await userEvent.click(checkboxes[1]);

    expect(checkboxes[0]).toBeChecked();
    expect(checkboxes[1]).toBeChecked();

    await waitFor(() => expect(resolvers).toHaveLength(1));
    const afterFirst: Project = {
      ...initial,
      steps: initial.steps.map((step, i) => (i === 0 ? { ...step, isDone: true } : step)),
    };
    resolvers[0]({ data: afterFirst });

    await waitFor(() => expect(resolvers).toHaveLength(2));
    expect(sentPayloads[1].steps.map((step) => step.isDone)).toEqual([true, true, true]);
    expect(sentPayloads[1].steps[0].paintIds).toEqual([101, 102]);
    expect(sentPayloads[1].steps[2].paintIds).toEqual([]);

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
