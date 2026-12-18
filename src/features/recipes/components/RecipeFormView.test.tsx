import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { renderWithIntl } from '@/test/render';
import { RecipeFormView } from './RecipeFormView';

const replace = vi.fn();
vi.mock('next-auth/react', () => ({ getSession: vi.fn() }));
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));
vi.mock('@/i18n/navigation', () => ({ useRouter: () => ({ replace }) }));
vi.mock('./PaintPicker', () => ({ PaintPicker: () => null }));

const initial = {
  name: 'Flesh',
  description: '',
  ingredients: [
    { paintId: 1, label: 'Red', hexCode: '#FF0000', ratio: 0.5 },
    { paintId: 2, label: 'White', hexCode: '#FFFFFF', ratio: 0.5 },
  ],
};

const renderForm = (props = {}) =>
  renderWithIntl(
    <QueryClientProvider client={new QueryClient()}>
      <RecipeFormView initial={initial} {...props} />
    </QueryClientProvider>,
  );

describe('RecipeFormView', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('shows the ratio total', () => {
    renderForm();
    expect(screen.getByTestId('ratio-total')).toHaveTextContent('1.00');
  });

  it('refuses to save when the ratios do not add up to 1, and tells why', async () => {
    const post = vi.spyOn(apiClient, 'post');
    renderForm();
    const ratio = screen.getByLabelText('Ratio of Red');
    await userEvent.clear(ratio);
    await userEvent.type(ratio, '0.2');
    await userEvent.click(screen.getByTestId('save-recipe'));
    expect(await screen.findByText('The ratios must add up to 1.00.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('saves a valid recipe with the rows numbered from 0, then opens it', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { id: 42 } });
    renderForm();
    await userEvent.click(screen.getByTestId('save-recipe'));
    await waitFor(() => expect(post).toHaveBeenCalledWith('/recipes', {
      name: 'Flesh', description: null,
      ingredients: [{ paintId: 1, ratio: 0.5, order: 0 }, { paintId: 2, ratio: 0.5, order: 1 }],
    }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/recipes/42'));
  });

  it('edits with PUT when it has an id', async () => {
    const put = vi.spyOn(apiClient, 'put').mockResolvedValue({});
    renderForm({ recipeId: 7 });
    await userEvent.click(screen.getByTestId('save-recipe'));
    await waitFor(() => expect(put).toHaveBeenCalledWith('/recipes/7', expect.objectContaining({ name: 'Flesh' })));
  });

  it('removes an ingredient', async () => {
    renderForm();
    await userEvent.click(screen.getByRole('button', { name: 'Remove Red' }));
    expect(screen.getAllByTestId('ingredient-row')).toHaveLength(1);
  });
});
