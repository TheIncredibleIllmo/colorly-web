import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '@/test/render';
import { RecipeDetailView } from './RecipeDetailView';

const recipe = vi.hoisted(() => ({ data: undefined as unknown }));
const addMissing = vi.hoisted(() => ({ mutate: vi.fn(), isPending: false }));
const renderBlob = vi.hoisted(() => vi.fn());
const shareCard = vi.hoisted(() => vi.fn());

vi.mock('@/features/shopping-list/api/useShoppingList', () => ({ useAddFromRecipes: () => addMissing }));
vi.mock('../lib/renderRecipeCard', () => ({
  renderRecipeCardBlob: renderBlob,
  shareOrDownloadRecipeCard: shareCard,
}));
vi.mock('../api/useRecipes', () => ({
  useRecipe: () => ({ isPending: false, isError: false, data: recipe.data }),
  useDeleteRecipe: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useFeatureFlags: () => ({ data: { 'RecipeConversion.Enabled': true } }),
  useConvertRecipe: () => ({ mutate: vi.fn(), isPending: false, isError: false, data: undefined }),
}));
vi.mock('@/features/paints/api/useExploreBrands', () => ({ useExploreBrands: () => ({ data: [{ id: 2, name: 'Vallejo', paintCount: 9 }] }) }));
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a>,
  useRouter: () => ({ push: vi.fn() }),
}));

const ingredient = { paintId: 1, ratio: 0.5, order: 1, inExistences: true, paint: { id: 1, name: 'Red', brand: 'Citadel', hexCode: '#FF0000' } };
const missingIngredient = { paintId: 2, ratio: 0.5, order: 2, inExistences: false, paint: { id: 2, name: 'White', brand: 'Vallejo', hexCode: '#FFFFFF' } };
const base = { id: 7, name: 'Flesh', description: null, createdAt: '2026-12-01T10:00:00Z', updatedAt: null, predictedHex: null as string | null };

describe('RecipeDetailView navigation', () => {
  beforeEach(() => addMissing.mutate.mockReset());

  it('has a back link to the recipe list at the top', () => {
    recipe.data = { ...base, ingredients: [ingredient], missingIngredients: 0 };
    renderWithIntl(<RecipeDetailView recipeId={7} />);

    expect(screen.getByTestId('back-to-recipes')).toHaveAttribute('href', '/recipes');
    expect(screen.getByTestId('back-to-recipes')).toHaveTextContent('Back to Recipes');
  });
});

describe('RecipeDetailView estimated mix and missing paints', () => {
  beforeEach(() => addMissing.mutate.mockReset());

  it('shows the Estimated mix swatch when predictedHex is present and hides it when null', () => {
    recipe.data = { ...base, predictedHex: '#CC6655', ingredients: [ingredient], missingIngredients: 0 };
    const { unmount } = renderWithIntl(<RecipeDetailView recipeId={7} />);

    expect(screen.getByTestId('estimated-mix')).toHaveTextContent('Estimated mix');
    expect(screen.getByTestId('estimated-mix')).toHaveTextContent('#CC6655');
    unmount();

    recipe.data = { ...base, predictedHex: null, ingredients: [ingredient], missingIngredients: 0 };
    renderWithIntl(<RecipeDetailView recipeId={7} />);
    expect(screen.queryByTestId('estimated-mix')).not.toBeInTheDocument();
  });

  it('marks owned and missing ingredients and offers Add missing paints only when at least one is missing', async () => {
    recipe.data = { ...base, ingredients: [ingredient], missingIngredients: 0 };
    const { unmount } = renderWithIntl(<RecipeDetailView recipeId={7} />);

    expect(screen.getByTestId('ingredient-owned')).toHaveTextContent('You have it');
    expect(screen.queryByTestId('add-missing-to-shopping-list')).not.toBeInTheDocument();
    unmount();

    recipe.data = { ...base, ingredients: [ingredient, missingIngredient], missingIngredients: 0 };
    renderWithIntl(<RecipeDetailView recipeId={7} />);

    expect(screen.getByTestId('ingredient-owned')).toHaveTextContent('You have it');
    expect(screen.getByTestId('ingredient-missing')).toHaveTextContent("You don't have it");
    await userEvent.click(screen.getByTestId('add-missing-to-shopping-list'));
    expect(addMissing.mutate).toHaveBeenCalledWith(7);
  });
});

describe('RecipeDetailView and deleted paints', () => {
  it('says nothing when no ingredient was removed', () => {
    recipe.data = { ...base, ingredients: [ingredient], missingIngredients: 0 };
    renderWithIntl(<RecipeDetailView recipeId={7} />);

    expect(screen.queryByTestId('missing-ingredients')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('recipe-ingredient')).toHaveLength(1);
  });

  it('tells how many ingredients were removed because their paints were deleted', () => {
    recipe.data = { ...base, ingredients: [ingredient], missingIngredients: 2 };
    renderWithIntl(<RecipeDetailView recipeId={7} />);

    expect(screen.getByTestId('missing-ingredients')).toHaveTextContent('2 ingredients were removed from this recipe');
    expect(screen.getAllByTestId('recipe-ingredient')).toHaveLength(1);
  });

  it('says one in the singular', () => {
    recipe.data = { ...base, ingredients: [ingredient], missingIngredients: 1 };
    renderWithIntl(<RecipeDetailView recipeId={7} />);

    expect(screen.getByTestId('missing-ingredients')).toHaveTextContent('1 ingredient was removed');
  });

  it('keeps the recipe, says all its ingredients were removed, and offers no conversion of nothing', () => {
    recipe.data = { ...base, ingredients: [], missingIngredients: 2 };
    renderWithIntl(<RecipeDetailView recipeId={7} />);

    expect(screen.getByTestId('recipe-title')).toHaveTextContent('Flesh');
    expect(screen.getByTestId('missing-ingredients')).toHaveTextContent('All the ingredients were removed');
    expect(screen.getByTestId('edit-recipe')).toBeInTheDocument();
    expect(screen.getByTestId('convert-go')).toBeDisabled();
  });

  it('speaks Spanish', () => {
    recipe.data = { ...base, ingredients: [], missingIngredients: 3 };
    renderWithIntl(<RecipeDetailView recipeId={7} />, 'es');

    expect(screen.getByTestId('missing-ingredients')).toHaveTextContent('Se quitaron todos los ingredientes');
  });
});

describe('RecipeDetailView save as picture', () => {
  beforeEach(() => {
    renderBlob.mockReset();
    shareCard.mockReset();
  });

  it('renders and shares or downloads the recipe picture when Save as picture is clicked', async () => {
    const fakeBlob = new Blob(['png'], { type: 'image/png' });
    renderBlob.mockResolvedValue(fakeBlob);
    shareCard.mockResolvedValue('downloaded');
    recipe.data = { ...base, predictedHex: '#CC6655', ingredients: [ingredient], missingIngredients: 0 };

    renderWithIntl(<RecipeDetailView recipeId={7} />);
    await userEvent.click(screen.getByTestId('save-recipe-picture'));

    expect(renderBlob).toHaveBeenCalledWith(expect.objectContaining({
      name: 'Flesh',
      predictedHex: '#CC6655',
      footerText: 'Colorly',
    }));
    expect(shareCard).toHaveBeenCalledWith(fakeBlob, 'Flesh');
  });
});
