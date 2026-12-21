import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '@/test/render';
import { RecipeDetailView } from './RecipeDetailView';

const recipe = vi.hoisted(() => ({ data: undefined as unknown }));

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

const ingredient = { paintId: 1, ratio: 0.5, order: 1, paint: { id: 1, name: 'Red', brand: 'Citadel', hexCode: '#FF0000' } };
const base = { id: 7, name: 'Flesh', description: null, createdAt: '2026-12-01T10:00:00Z', updatedAt: null };

describe('RecipeDetailView navigation', () => {
  it('has a back link to the recipe list at the top', () => {
    recipe.data = { ...base, ingredients: [ingredient], missingIngredients: 0 };
    renderWithIntl(<RecipeDetailView recipeId={7} />);

    expect(screen.getByTestId('back-to-recipes')).toHaveAttribute('href', '/recipes');
    expect(screen.getByTestId('back-to-recipes')).toHaveTextContent('Back to Recipes');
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
