import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithIntl } from '@/test/render';
import type { PaintMatch } from '@/features/paints/types';
import { MatchResults } from './MatchResults';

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

  it('says so when nothing is close', () => {
    renderWithIntl(<MatchResults pending={false} matches={[]} />);
    expect(screen.getByText('No paints found.')).toBeInTheDocument();
  });
});
