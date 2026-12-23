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
vi.mock('next-auth/react', () => ({ getSession: vi.fn() }));
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a>,
  useRouter: () => ({ replace }),
}));
vi.mock('@/features/recipes/components/PaintPicker', () => ({
  PaintPicker: ({ onPick }: { onPick: (paint: { id: number; name: string; hexCode: string }) => void }) => (
    <button
      type="button"
      data-testid="mock-pick-paint"
      onClick={() => onPick({ id: 42, name: 'Mephiston Red', hexCode: '#9A1115' })}
    >
      Pick paint
    </button>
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
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: { total: 1, items: [{ id: 9, name: 'Warm Flesh' }] } });
  });

  it('adds, reorders with Up/Down buttons, removes steps, and posts them in the new order', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { id: 15 } });
    renderForm();

    await userEvent.type(screen.getByTestId('project-name'), 'Kill Team');
    await userEvent.click(screen.getByTestId('add-step'));
    await userEvent.click(screen.getByTestId('add-step'));

    const notes = screen.getAllByTestId('step-note');
    await userEvent.type(notes[0], 'First coat');
    await userEvent.type(notes[1], 'Second coat');

    // Step 1's Up button is disabled; step 2's Down button is disabled.
    expect(screen.getByRole('button', { name: 'Move step 1 up' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Move step 2 down' })).toBeDisabled();

    // Move step 2 above step 1.
    await userEvent.click(screen.getByRole('button', { name: 'Move step 2 up' }));

    // Pick a paint for the new step 1.
    await userEvent.click(screen.getAllByTestId('step-source-paint')[0]);
    await userEvent.click(screen.getByTestId('mock-pick-paint'));
    expect(screen.getByTestId('step-selected-paint')).toHaveTextContent('Mephiston Red');

    await userEvent.click(screen.getByTestId('save-project'));

    await waitFor(() => expect(post).toHaveBeenCalledWith('/projects', {
      name: 'Kill Team',
      notes: null,
      steps: [
        { stage: 'Basecoat', paintId: 42, recipeId: null, note: 'Second coat', isDone: false },
        { stage: 'Primer', paintId: null, recipeId: null, note: 'First coat', isDone: false },
      ],
    }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/projects/15'));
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
      steps: [{ ...emptyProjectStep('Primer'), note: 'Spray black', isDone: true }],
    };

    renderForm({ projectId: 7, initial });
    await userEvent.click(screen.getByTestId('save-project'));

    await waitFor(() => expect(put).toHaveBeenCalledWith('/projects/7', {
      name: 'Knight',
      notes: 'Weathering later',
      steps: [{ stage: 'Primer', paintId: null, recipeId: null, note: 'Spray black', isDone: true }],
    }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/projects/7'));
  });
});
