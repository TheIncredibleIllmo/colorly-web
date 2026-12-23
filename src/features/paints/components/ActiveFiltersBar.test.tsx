import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '@/test/render';
import { NO_FILTERS } from '../lib/paintFilters';
import { ActiveFiltersBar } from './ActiveFiltersBar';

describe('ActiveFiltersBar', () => {
  it('shows only the count without a sticky bar when no filters are active', () => {
    renderWithIntl(<ActiveFiltersBar filters={NO_FILTERS} total={42} onClear={vi.fn()} />);

    expect(screen.getByText('42 paints')).toBeInTheDocument();
    expect(screen.queryByTestId('active-filters-bar')).not.toBeInTheDocument();
    expect(screen.queryByTestId('clear-filters')).not.toBeInTheDocument();
  });

  it('shows the sticky summary of active filters with the count and clears them when clicked', async () => {
    const onClear = vi.fn();
    renderWithIntl(
      <ActiveFiltersBar
        filters={{ ...NO_FILTERS, q: 'blue', colorFamily: 'Blue', finish: 'Matte', owned: true, favorite: true }}
        total={5}
        onClear={onClear}
      />,
    );

    expect(screen.getByTestId('active-filters-bar')).toBeInTheDocument();
    expect(screen.getByText('5 paints')).toBeInTheDocument();
    expect(screen.getByTestId('active-filters-summary')).toHaveTextContent('“blue” · Blue · Matte · I own it · Favorites');

    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });
});
