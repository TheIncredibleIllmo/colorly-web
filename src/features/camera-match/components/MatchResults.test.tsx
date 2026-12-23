import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '@/test/render';
import type { PaintMatch } from '@/features/paints/types';
import { MatchResults } from './MatchResults';

// The dialog has its own tests; here it only has to be told which paint to open.
vi.mock('@/features/paints/components/PaintDetailDialog', () => ({
  PaintDetailDialog: ({ paintId }: { paintId?: number }) => (paintId === undefined ? null : <div data-testid="detail-open">{paintId}</div>),
}));
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => <a href={href} {...props}>{children}</a>,
}));

const match = (overrides: Partial<PaintMatch>): PaintMatch => ({
  paintId: 1, brand: 'Citadel', category: 'Base', name: 'Leadbelcher', hexCode: '#888B8D', isDiscontinued: false, deltaE: 1.2, confidence: 94.4, matchQuality: 'Excellent', ...overrides,
});

describe('MatchResults', () => {
  it('shows nothing before a capture', () => {
    const { container } = renderWithIntl(<MatchResults pending={false} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows a loading list while matching', () => {
    renderWithIntl(<MatchResults pending />);
    expect(screen.getByTestId('match-loading')).toBeInTheDocument();
  });

  it('lists matches best first with a rounded confidence and the Discontinued tag', () => {
    renderWithIntl(<MatchResults pending={false} matches={[match({}), match({ paintId: 2, name: 'Old Grey', isDiscontinued: true, confidence: 71.5 })]} />);
    const rows = screen.getAllByTestId('match-row');
    expect(rows[0]).toHaveTextContent('Leadbelcher');
    expect(rows[0]).toHaveTextContent('Citadel · Base');
    expect(rows[0]).toHaveTextContent('94% match');
    expect(rows[1]).toHaveTextContent('72% match');
    expect(rows[1]).toHaveTextContent('Discontinued');
  });

  it('opens the details of the paint whose row is pressed', async () => {
    renderWithIntl(<MatchResults pending={false} matches={[match({}), match({ paintId: 2, name: 'Old Grey' })]} />);
    expect(screen.queryByTestId('detail-open')).not.toBeInTheDocument();

    await userEvent.click(screen.getAllByTestId('match-open')[1]);

    expect(screen.getByTestId('detail-open')).toHaveTextContent('2');
  });

  it('says so when nothing is close', () => {
    renderWithIntl(<MatchResults pending={false} matches={[]} />);
    expect(screen.getByText('No paints found.')).toBeInTheDocument();
  });

  it('links each row to start a new recipe with that paint', () => {
    renderWithIntl(<MatchResults pending={false} matches={[match({ paintId: 1, name: 'Leadbelcher' }), match({ paintId: 9, name: 'Mephiston Red' })]} />);

    const links = screen.getAllByTestId('match-add-to-recipe');
    expect(links[0]).toHaveAttribute('href', '/recipes/new?paintId=1');
    expect(links[0]).toHaveAttribute('aria-label', 'Add Leadbelcher to recipe');
    expect(links[1]).toHaveAttribute('href', '/recipes/new?paintId=9');
    expect(screen.queryByTestId('detail-open')).not.toBeInTheDocument();
  });
});
