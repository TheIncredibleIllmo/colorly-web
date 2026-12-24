import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, AxiosHeaders } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { renderWithIntl } from '@/test/render';
import { emptyProjectStep, type ProjectForm } from '../schemas/projectSchema';
import { ProjectFormView } from './ProjectFormView';

const replace = vi.fn();
const searchParams = vi.hoisted(() => ({ current: new URLSearchParams() }));
vi.mock('next/navigation', () => ({ useSearchParams: () => searchParams.current }));
vi.mock('next-auth/react', () => ({ getSession: vi.fn() }));
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a>,
  useRouter: () => ({ replace }),
}));

const MOCK_PAINTS = [
  { id: 1, name: 'Chaos Black', brand: 'Citadel', brandCode: '21-25', hexCode: '#111111' },
  { id: 2, name: 'Mephiston Red', brand: 'Citadel', brandCode: '21-03', hexCode: '#9A1115' },
  { id: 3, name: 'Evil Sunz Scarlet', brand: 'Citadel', brandCode: '22-03', hexCode: '#C01411' },
  { id: 4, name: 'Wild Rider Red', brand: 'Citadel', brandCode: '22-04', hexCode: '#E82E1B' },
  { id: 5, name: 'Nuln Oil', brand: 'Citadel', brandCode: '24-14', hexCode: '#14100E' },
  { id: 6, name: 'Wraithbone', brand: 'Citadel', brandCode: '21-53', hexCode: '#DBD1B2' },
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

const renderForm = (props: { projectId?: number; initial?: ProjectForm } = {}) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderWithIntl(
    <QueryClientProvider client={client}>
      <ProjectFormView {...props} />
    </QueryClientProvider>,
  );
};

describe('ProjectFormView', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    replace.mockReset();
    searchParams.current = new URLSearchParams();
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: { total: 1, items: [{ id: 9, name: 'Warm Flesh' }] } });
  });

  it('requires at least one paint in paints mode, supports adding/reordering multiple paints, prevents duplicates, and hides the picker at 6', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { id: 15 } });
    renderForm();

    await userEvent.type(screen.getByTestId('project-name'), 'Kill Team');
    await userEvent.click(screen.getByTestId('add-step'));

    // No "None" source exists; Paints is the default.
    expect(screen.queryByTestId('step-source-none')).not.toBeInTheDocument();
    expect(screen.getByTestId('step-source-paints')).toHaveAttribute('aria-pressed', 'true');

    // Submitting with no paint shows the plain error.
    await userEvent.click(screen.getByTestId('save-project'));
    expect(await screen.findByTestId('step-paint-error')).toHaveTextContent('Choose at least one paint.');
    expect(post).not.toHaveBeenCalled();

    // Pick first paint: picker closes and "Add another paint" appears.
    await userEvent.click(screen.getByTestId('mock-pick-paint-2'));
    expect(screen.getByTestId('step-paints-count')).toHaveTextContent('1 of 6 paints');
    expect(screen.queryByTestId('mock-paint-picker')).not.toBeInTheDocument();

    // Open picker again, try adding the same paint -> blocked with a message.
    await userEvent.click(screen.getByTestId('add-step-paint'));
    await userEvent.click(screen.getByTestId('mock-pick-paint-2'));
    expect(screen.getByTestId('step-paint-duplicate')).toHaveTextContent('That paint is already in this step.');
    expect(screen.getAllByTestId('step-selected-paint')).toHaveLength(1);

    // Pick a second paint, then reorder it above the first.
    await userEvent.click(screen.getByTestId('mock-pick-paint-1'));
    expect(screen.getByTestId('step-paints-count')).toHaveTextContent('2 of 6 paints');
    await userEvent.click(screen.getByRole('button', { name: 'Move Chaos Black up' }));

    // Fill up to 6 paints: at 6, the picker and "Add another paint" button disappear.
    for (const id of [3, 4, 5, 6]) {
      await userEvent.click(screen.getByTestId('add-step-paint'));
      await userEvent.click(screen.getByTestId(`mock-pick-paint-${id}`));
    }
    expect(screen.getByTestId('step-paints-count')).toHaveTextContent('6 of 6 paints');
    expect(screen.queryByTestId('add-step-paint')).not.toBeInTheDocument();
    expect(screen.queryByTestId('mock-paint-picker')).not.toBeInTheDocument();

    await userEvent.click(screen.getByTestId('save-project'));
    await waitFor(() => expect(post).toHaveBeenCalledWith('/projects', {
      name: 'Kill Team',
      notes: null,
      steps: [
        { stage: 'Primer', paintIds: [1, 2, 3, 4, 5, 6], recipeId: null, note: null, isDone: false },
      ],
    }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/projects/15'));
  });

  it('reorders steps with Up/Down buttons and posts them in the new order', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { id: 16 } });
    renderForm();

    await userEvent.type(screen.getByTestId('project-name'), 'Squad');
    await userEvent.click(screen.getByTestId('add-step'));
    await userEvent.click(screen.getByTestId('mock-pick-paint-1'));

    await userEvent.click(screen.getByTestId('add-step'));
    await userEvent.click(screen.getByTestId('mock-pick-paint-2'));

    expect(screen.getByRole('button', { name: 'Move step 1 up' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Move step 2 down' })).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Move step 2 up' }));
    await userEvent.click(screen.getByTestId('save-project'));

    await waitFor(() => expect(post).toHaveBeenCalledWith('/projects', {
      name: 'Squad',
      notes: null,
      steps: [
        { stage: 'Basecoat', paintIds: [2], recipeId: null, note: null, isDone: false },
        { stage: 'Primer', paintIds: [1], recipeId: null, note: null, isDone: false },
      ],
    }));
  });

  it('explains the 100-project limit in plain words on a 409 response and keeps form inputs', async () => {
    const conflict = new AxiosError('Conflict', 'ERR_BAD_REQUEST', undefined, undefined, {
      status: 409,
      statusText: 'Conflict',
      headers: new AxiosHeaders(),
      config: { headers: new AxiosHeaders() },
      data: { title: 'Projects.LimitReached' },
    });
    vi.spyOn(apiClient, 'post').mockRejectedValue(conflict);

    renderForm();
    await userEvent.type(screen.getByTestId('project-name'), 'One Too Many');
    await userEvent.click(screen.getByTestId('save-project'));

    expect(await screen.findByTestId('project-limit-error')).toHaveTextContent('already have 100 projects');
    expect(screen.getByTestId('project-name')).toHaveValue('One Too Many');
  });

  it('edits an existing project with PUT and preserves step done state', async () => {
    const put = vi.spyOn(apiClient, 'put').mockResolvedValue({ data: { id: 7 } });
    const initial: ProjectForm = {
      name: 'Knight',
      notes: 'Weathering later',
      steps: [{
        ...emptyProjectStep('Primer'),
        paints: [{ paintId: 1, name: 'Chaos Black', subtitle: 'Citadel · 21-25', hexCode: '#111111' }],
        note: 'Spray black',
        isDone: true,
      }],
    };

    renderForm({ projectId: 7, initial });
    await userEvent.click(screen.getByTestId('save-project'));

    await waitFor(() => expect(put).toHaveBeenCalledWith('/projects/7', {
      name: 'Knight',
      notes: 'Weathering later',
      steps: [{ stage: 'Primer', paintIds: [1], recipeId: null, note: 'Spray black', isDone: true }],
    }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/projects/7'));
  });

  it('prefills steps from ?paints= with a skeleton while loading, Basecoat then Layer, leaving out failed paints', async () => {
    searchParams.current = new URLSearchParams('paints=2,bad,0,-1,99,1');
    let resolvePaint2!: (value: unknown) => void;
    const paint2Pending = new Promise((resolve) => { resolvePaint2 = resolve; });

    vi.spyOn(apiClient, 'get').mockImplementation(async (url) => {
      if (url === '/paints/2') return paint2Pending as Promise<{ data: unknown }>;
      if (url === '/paints/99') throw new Error('not found');
      if (url === '/paints/1') {
        return { data: { id: 1, brandId: 1, brand: 'Citadel', name: 'Chaos Black', brandCode: '21-25', hexCode: '#111111', isDiscontinued: false } };
      }
      return { data: { total: 0, items: [] } };
    });

    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { id: 22 } });
    renderForm();

    expect(screen.getByTestId('project-form-loading')).toBeInTheDocument();

    resolvePaint2({ data: { id: 2, brandId: 1, brand: 'Citadel', name: 'Mephiston Red', brandCode: '21-03', hexCode: '#9A1115', isDiscontinued: false } });

    expect(await screen.findByTestId('project-form')).toBeInTheDocument();
    expect(screen.getByTestId('project-name')).toHaveValue('');
    expect(screen.getAllByTestId('project-step-row')).toHaveLength(2);
    expect(screen.getAllByTestId('step-selected-paint')[0]).toHaveTextContent('Mephiston Red');
    expect(screen.getAllByTestId('step-selected-paint')[1]).toHaveTextContent('Chaos Black');

    await userEvent.type(screen.getByTestId('project-name'), 'Wheel Palette');
    await userEvent.click(screen.getByTestId('save-project'));

    await waitFor(() => expect(post).toHaveBeenCalledWith('/projects', {
      name: 'Wheel Palette',
      notes: null,
      steps: [
        { stage: 'Basecoat', paintIds: [2], recipeId: null, note: null, isDone: false },
        { stage: 'Layer', paintIds: [1], recipeId: null, note: null, isDone: false },
      ],
    }));
  });
});
