import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '@/test/render';
import { CATEGORY_SEARCH_MIN } from '../constants';
import { BrandCategoriesView } from './BrandCategoriesView';

let categoryNames: string[] = [];
let brandLogoUrl: string | null = null;
vi.mock('next/navigation', () => ({ useParams: () => ({ brandSlug: 'vallejo' }) }));
vi.mock('@/i18n/navigation', () => ({ Link: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock('../api/useExploreBrands', () => ({ useExploreBrands: () => ({ data: [{ id: 1, slug: 'vallejo' }], isSuccess: true, isError: false }) }));
vi.mock('../api/useExploreBrand', () => ({
  useExploreBrand: () => ({
    isError: false,
    data: {
      brand: { id: 1, name: 'Vallejo', logoUrl: brandLogoUrl, paintCount: 100, categoryCount: categoryNames.length },
      categories: categoryNames.map((name) => ({ name, paintCount: 5, sampleHexCodes: [] })),
    },
  }),
}));

const names = (count: number) => Array.from({ length: count }, (_, index) => (index === 0 ? 'Model Color' : `Range ${index}`));

describe('BrandCategoriesView', () => {
  beforeEach(() => {
    categoryNames = [];
    brandLogoUrl = null;
  });

  it('shows the brand logo in a 4rem-tall white box next to the title when the brand has one', () => {
    brandLogoUrl = 'https://logos.test/vallejo.webp';
    renderWithIntl(<BrandCategoriesView />);

    const logoBox = screen.getByTestId('brand-logo');
    expect(logoBox).toHaveClass('h-16', 'max-w-32', 'bg-white');
    expect(logoBox.querySelector('img')).toHaveAttribute('src', 'https://logos.test/vallejo.webp');
  });

  it('omits the logo box when the brand has no logo', () => {
    renderWithIntl(<BrandCategoriesView />);

    expect(screen.queryByTestId('brand-logo')).not.toBeInTheDocument();
  });

  it('has no search box for a few categories', () => {
    categoryNames = names(CATEGORY_SEARCH_MIN - 1);
    renderWithIntl(<BrandCategoriesView />);

    expect(screen.queryByTestId('category-search')).not.toBeInTheDocument();
  });

  it('filters the category tiles as you type, and always keeps All paints', async () => {
    categoryNames = names(CATEGORY_SEARCH_MIN + 4);
    renderWithIntl(<BrandCategoriesView />);

    await userEvent.type(screen.getByRole('searchbox', { name: 'Search categories…' }), 'model');

    expect(screen.getByText('Model Color')).toBeInTheDocument();
    expect(screen.queryByText('Range 3')).not.toBeInTheDocument();
    expect(screen.getByText('All Vallejo paints')).toBeInTheDocument();
  });

  it('says so when no category matches', async () => {
    categoryNames = names(CATEGORY_SEARCH_MIN);
    renderWithIntl(<BrandCategoriesView />);

    await userEvent.type(screen.getByTestId('category-search'), 'zzz');

    expect(screen.getByTestId('no-categories-match')).toBeInTheDocument();
  });
});
