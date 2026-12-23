import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { renderWithIntl } from '@/test/render';
import { SearchField } from './SearchField';

function ControlledSearch({ initial = '' }: { initial?: string }) {
  const [value, setValue] = useState(initial);
  return <SearchField type="search" placeholder="Search paints" value={value} onChange={(event) => setValue(event.target.value)} />;
}

describe('SearchField', () => {
  it('hides the clear button when empty and shows it once text is entered', async () => {
    renderWithIntl(<ControlledSearch />);

    expect(screen.queryByTestId('search-clear')).not.toBeInTheDocument();
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search paints' }), 'blue');

    expect(screen.getByRole('button', { name: 'Clear search' })).toBeInTheDocument();
  });

  it('clears the text and returns focus to the input when the clear button is pressed', async () => {
    renderWithIntl(<ControlledSearch initial="Vallejo" />);
    const input = screen.getByRole('searchbox', { name: 'Search paints' });

    await userEvent.click(screen.getByRole('button', { name: 'Clear search' }));

    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
    expect(screen.queryByTestId('search-clear')).not.toBeInTheDocument();
  });
});
