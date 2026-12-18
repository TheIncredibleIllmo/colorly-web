import { screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '@/test/render';
import { BrandTile } from './BrandTile';

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children: ReactNode }) => <a href={href} {...rest}>{children}</a>,
}));

const vallejo = { id: 1, name: 'Vallejo', slug: 'vallejo', paintCount: 728, categoryCount: 16 };

describe('BrandTile', () => {
  it('links to the brand with its counts', () => {
    renderWithIntl(<BrandTile brand={vallejo} />);

    expect(screen.getByRole('link')).toHaveAttribute('href', '/explore/vallejo');
    expect(screen.getByText('728 paints')).toBeInTheDocument();
    expect(screen.getByText('16 categories')).toBeInTheDocument();
  });

  it('shows the logo instead of the name when there is one', () => {
    renderWithIntl(<BrandTile brand={{ ...vallejo, logoUrl: 'https://logos.test/v.webp' }} />);

    expect(screen.getByRole('img', { name: 'Vallejo' })).toHaveAttribute('src', 'https://logos.test/v.webp');
  });

  it('is dimmed and goes nowhere while the brand has no paints', () => {
    renderWithIntl(<BrandTile brand={{ ...vallejo, paintCount: 0, categoryCount: 0 }} />);

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByText('No paints')).toBeInTheDocument();
  });

  it('counts in Spanish', () => {
    renderWithIntl(<BrandTile brand={{ ...vallejo, paintCount: 1, categoryCount: 2 }} />, 'es');

    expect(screen.getByText('1 pintura')).toBeInTheDocument();
    expect(screen.getByText('2 categorías')).toBeInTheDocument();
  });
});
