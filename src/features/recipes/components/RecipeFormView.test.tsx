import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { renderWithIntl } from '@/test/render';
import { RecipeFormView } from './RecipeFormView';

const replace = vi.fn();
let queryString = '';
vi.mock('next-auth/react', () => ({ getSession: vi.fn() }));
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(queryString) }));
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
  beforeEach(() => {
    vi.restoreAllMocks();
    queryString = '';
  });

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

  it('prefills the ingredient list when opened with a valid paintId query parameter', async () => {
    queryString = 'paintId=7';
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: { id: 7, brandId: 1, brand: 'Vallejo', name: 'Dark Prussian Blue', hexCode: '#112244', isDiscontinued: false },
    });

    renderWithIntl(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <RecipeFormView />
      </QueryClientProvider>,
    );

    expect(await screen.findByText('Dark Prussian Blue')).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith('/paints/7', expect.anything());
    expect(screen.getByLabelText('Ratio of Dark Prussian Blue')).toHaveValue(1);

    // Removing the prefilled paint must not re-add it.
    await userEvent.click(screen.getByRole('button', { name: 'Remove Dark Prussian Blue' }));
    expect(screen.queryByTestId('ingredient-row')).not.toBeInTheDocument();
  });

  it('ignores an invalid paintId query parameter without calling the API', () => {
    queryString = 'paintId=-5';
    const get = vi.spyOn(apiClient, 'get');

    renderWithIntl(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <RecipeFormView />
      </QueryClientProvider>,
    );

    expect(get).not.toHaveBeenCalled();
    expect(screen.getByTestId('no-ingredients')).toBeInTheDocument();
  });

  it('prefills two paints and their ratios when opened from a suggested mix', async () => {
    queryString = 'paintId=7:0.67,8:0.33';
    vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => ({
      data: url === '/paints/7'
        ? { id: 7, brandId: 1, brand: 'Citadel', name: 'Mephiston Red', hexCode: '#9A1115', isDiscontinued: false }
        : { id: 8, brandId: 1, brand: 'Citadel', name: 'Abaddon Black', hexCode: '#231F20', isDiscontinued: false },
    }));

    renderWithIntl(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <RecipeFormView />
      </QueryClientProvider>,
    );

    expect(await screen.findByText('Mephiston Red')).toBeInTheDocument();
    expect(screen.getByText('Abaddon Black')).toBeInTheDocument();
    expect(screen.getByLabelText('Ratio of Mephiston Red')).toHaveValue(0.67);
    expect(screen.getByLabelText('Ratio of Abaddon Black')).toHaveValue(0.33);
    expect(screen.getByTestId('ratio-total')).toHaveTextContent('1.00');
  });
});
