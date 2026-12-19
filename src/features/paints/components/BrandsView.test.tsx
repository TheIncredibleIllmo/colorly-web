import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import en from '../../../../messages/en.json';
import { BrandsView } from './BrandsView';

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children: ReactNode }) => <a href={href} {...rest}>{children}</a>,
}));
vi.mock('../api/useExploreBrands', () => ({
  useExploreBrands: () => ({ isPending: false, isError: false, data: [{ id: 1, name: 'Vallejo', slug: 'vallejo', paintCount: 728, categoryCount: 16, logoUrl: null }] }),
}));

const view = () => render(
  <NextIntlClientProvider locale="en" messages={en}>
    <QueryClientProvider client={new QueryClient()}><BrandsView /></QueryClientProvider>
  </NextIntlClientProvider>,
);

describe('BrandsView', () => {
  it('has no search bar: the paint list has the search among its filters', () => {
    view();

    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('search')).not.toBeInTheDocument();
  });

  it('opens the list of every paint from a link', () => {
    view();

    expect(screen.getByTestId('browse-all-paints')).toHaveAttribute('href', '/explore/paints');
  });

  it('shows a tile per brand', () => {
    view();

    expect(screen.getByRole('link', { name: /Vallejo/ })).toHaveAttribute('href', '/explore/vallejo');
  });
});
