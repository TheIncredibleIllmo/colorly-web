import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '@/test/render';
import type { PaintListItem } from '../types';
import { PaintRow } from './PaintRow';

const white: PaintListItem = {
  id: 7, brandId: 1, brand: 'Vallejo', category: 'Model Color', brandCode: '70.951',
  name: 'White', nameEs: 'Blanco', hexCode: '#FFFFFF', isDiscontinued: false,
};

describe('PaintRow', () => {
  it('shows the name and "brand · category · code"', () => {
    renderWithIntl(<ul><PaintRow paint={white} onOpen={vi.fn()} /></ul>);

    expect(screen.getByText('White')).toBeInTheDocument();
    expect(screen.getByText('Vallejo · Model Color · 70.951')).toBeInTheDocument();
    expect(screen.queryByText('Discontinued')).not.toBeInTheDocument();
  });

  it('shows the Spanish name in Spanish, and the English one when there is none', () => {
    renderWithIntl(
      <ul>
        <PaintRow paint={white} onOpen={vi.fn()} />
        <PaintRow paint={{ ...white, id: 8, name: 'Leadbelcher', nameEs: null }} onOpen={vi.fn()} />
      </ul>,
      'es',
    );

    expect(screen.getByText('Blanco')).toBeInTheDocument();
    expect(screen.getByText('Leadbelcher')).toBeInTheDocument();
  });

  it('tags a discontinued paint and its finish', () => {
    renderWithIntl(<ul><PaintRow paint={{ ...white, isDiscontinued: true, finish: 'Matt' }} onOpen={vi.fn()} /></ul>);

    expect(screen.getByText('Discontinued')).toBeInTheDocument();
    expect(screen.getByText('Matt')).toBeInTheDocument();
  });

  it('puts the extra detail (the pot count) with the tags and the actions apart from the details', () => {
    renderWithIntl(<ul><PaintRow paint={{ ...white, finish: 'Matt' }} onOpen={vi.fn()} meta={<span>2 pots</span>} actions={<button type="button">Heart</button>} /></ul>);

    const details = screen.getByText('White').closest('button');
    expect(details).toHaveTextContent('Matt');
    expect(details).toHaveTextContent('2 pots');
    expect(details).not.toContainElement(screen.getByRole('button', { name: 'Heart' }));
  });

  it('opens the paint when tapped', async () => {
    const onOpen = vi.fn();
    renderWithIntl(<ul><PaintRow paint={white} onOpen={onOpen} /></ul>);

    await userEvent.click(screen.getByRole('button'));

    expect(onOpen).toHaveBeenCalledWith(7);
  });

  it('renders a 5rem full-height rounded color block inside the clickable row, and hatches clear paints', () => {
    const { unmount } = renderWithIntl(<ul><PaintRow paint={white} onOpen={vi.fn()} /></ul>);

    const swatch = screen.getByRole('button').querySelector('span[aria-hidden="true"]');
    expect(swatch).toHaveClass('w-20', 'min-h-20', 'self-stretch', 'rounded-xl', 'border');
    expect(swatch).toHaveStyle({ backgroundColor: '#FFFFFF' });
    unmount();

    renderWithIntl(<ul><PaintRow paint={{ ...white, hexCode: null }} onOpen={vi.fn()} /></ul>);
    const clearSwatch = screen.getByRole('button').querySelector('span[aria-hidden="true"]');
    expect(clearSwatch).toHaveClass('w-20', 'min-h-20', 'self-stretch', 'rounded-xl', 'swatch-clear');
  });
});
