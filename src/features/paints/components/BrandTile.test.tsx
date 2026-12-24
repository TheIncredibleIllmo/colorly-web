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
  it('links to the brand with both counts on one muted line', () => {
    renderWithIntl(<BrandTile brand={vallejo} />);

    expect(screen.getByRole('link')).toHaveAttribute('href', '/explore/vallejo');
    expect(screen.getByText('728 paints')).toBeInTheDocument();
    expect(screen.getByText('16 categories')).toBeInTheDocument();
    expect(screen.getByText('728 paints').parentElement).toHaveTextContent('728 paints · 16 categories');
  });

  it('shows the logo across the top in a 7rem white box capped at 256px wide, with the name below', () => {
    renderWithIntl(<BrandTile brand={{ ...vallejo, logoUrl: 'https://logos.test/v.webp' }} />);

    const logoBox = screen.getByTestId('brand-logo');
    expect(logoBox).toHaveClass('h-28', 'w-full', 'bg-white');
    expect(logoBox.firstElementChild).toHaveClass('max-w-64');
    expect(logoBox.querySelector('img')).toHaveAttribute('src', 'https://logos.test/v.webp');
    expect(screen.queryByTestId('brand-initials')).not.toBeInTheDocument();
    expect(screen.getByText('Vallejo')).toBeInTheDocument();
  });

  it('shows a muted initials box of the same height when there is no logo', () => {
    const { unmount } = renderWithIntl(<BrandTile brand={vallejo} />);

    const initials = screen.getByTestId('brand-initials');
    expect(initials).toHaveClass('h-28', 'w-full', 'bg-muted', 'font-heading');
    expect(initials).toHaveTextContent('VAL');
    expect(initials).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByTestId('brand-logo')).not.toBeInTheDocument();
    expect(screen.getByText('Vallejo')).toBeInTheDocument();
    unmount();

    renderWithIntl(<BrandTile brand={{ ...vallejo, name: 'Green Stuff World' }} />);
    expect(screen.getByTestId('brand-initials')).toHaveTextContent('GSW');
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
