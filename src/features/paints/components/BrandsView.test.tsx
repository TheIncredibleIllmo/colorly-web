import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import userEvent from '@testing-library/user-event';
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
  it('searches the brands by name', async () => {
    view();

    await userEvent.type(screen.getByRole('searchbox', { name: 'Search brands' }), 'zzz');

    expect(screen.queryByRole('link', { name: /Vallejo/ })).not.toBeInTheDocument();
    expect(screen.getByTestId('no-brands')).toBeInTheDocument();
  });

  it('finds a brand even with a typo', async () => {
    view();

    await userEvent.type(screen.getByRole('searchbox', { name: 'Search brands' }), 'vlalejo');

    expect(screen.getByRole('link', { name: /Vallejo/ })).toBeInTheDocument();
  });

  it('keeps the brand that matches the typed name', async () => {
    view();

    await userEvent.type(screen.getByRole('searchbox', { name: 'Search brands' }), 'valle');

    expect(screen.getByRole('link', { name: /Vallejo/ })).toBeInTheDocument();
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
