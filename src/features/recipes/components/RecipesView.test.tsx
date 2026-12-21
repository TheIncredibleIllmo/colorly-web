import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { renderWithIntl } from '@/test/render';
import { RecipesView } from './RecipesView';

vi.mock('next-auth/react', () => ({ getSession: vi.fn() }));
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();

describe('RecipesView', () => {
  afterEach(() => vi.restoreAllMocks());

  it('says how long ago each recipe was edited, without next-intl asking for a clock', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: { total: 1, items: [{ id: 1, name: 'Flesh', swatches: ['#FF0000'], ingredientCount: 2, missingIngredients: 0, createdAt: hourAgo, updatedAt: null }] },
    });

    renderWithIntl(<QueryClientProvider client={new QueryClient()}><RecipesView /></QueryClientProvider>);

    expect(await screen.findByText(/Edited 1 hour ago/)).toBeInTheDocument();
    expect(consoleError).not.toHaveBeenCalled(); // next-intl logs ENVIRONMENT_FALLBACK when relativeTime gets no `now`
  });

  it('warns on a card whose paints were deleted, and only on that card', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: {
        total: 2,
        items: [
          { id: 1, name: 'Damaged', swatches: [], ingredientCount: 0, missingIngredients: 2, createdAt: hourAgo, updatedAt: null },
          { id: 2, name: 'Fine', swatches: ['#FF0000'], ingredientCount: 2, missingIngredients: 0, createdAt: hourAgo, updatedAt: null },
        ],
      },
    });

    renderWithIntl(<QueryClientProvider client={new QueryClient()}><RecipesView /></QueryClientProvider>);

    const warnings = await screen.findAllByTestId('recipe-missing');
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toHaveTextContent('2 ingredients removed: their paints were deleted');
  });

  it('deletes a recipe from its card only after the owner confirms', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: { total: 1, items: [{ id: 7, name: 'Flesh', swatches: ['#FF0000'], ingredientCount: 2, missingIngredients: 0, createdAt: hourAgo, updatedAt: null }] },
    });
    const remove = vi.spyOn(apiClient, 'delete').mockResolvedValue({ data: null });
    renderWithIntl(<QueryClientProvider client={new QueryClient()}><RecipesView /></QueryClientProvider>);

    await userEvent.click(await screen.findByRole('button', { name: 'Delete “Flesh”' }));
    expect(remove).not.toHaveBeenCalled(); // asked first
    await userEvent.click(await screen.findByTestId('confirm-delete-card'));

    await waitFor(() => expect(remove).toHaveBeenCalledWith('/recipes/7'));
  });

  it('keeps the recipe when the owner cancels', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: { total: 1, items: [{ id: 7, name: 'Flesh', swatches: [], ingredientCount: 1, missingIngredients: 0, createdAt: hourAgo, updatedAt: null }] },
    });
    const remove = vi.spyOn(apiClient, 'delete').mockResolvedValue({ data: null });
    renderWithIntl(<QueryClientProvider client={new QueryClient()}><RecipesView /></QueryClientProvider>);

    await userEvent.click(await screen.findByRole('button', { name: 'Delete “Flesh”' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel' }));

    expect(remove).not.toHaveBeenCalled();
  });

  it('puts the delete button inside the recipe card, on its right', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: { total: 1, items: [{ id: 1, name: 'Flesh', swatches: ['#FF0000'], ingredientCount: 2, missingIngredients: 0, createdAt: hourAgo, updatedAt: null }] },
    });
    renderWithIntl(<QueryClientProvider client={new QueryClient()}><RecipesView /></QueryClientProvider>);

    const remove = await screen.findByTestId('delete-recipe-card');
    const card = remove.closest('[data-slot="card"]');
    const link = card?.querySelector('a');
    if (!link) throw new Error('the card has no link');
    expect(link).toHaveAttribute('href', '/recipes/1');
    expect(link?.compareDocumentPosition(remove) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy(); // delete comes after the recipe, on the right
  });
});
