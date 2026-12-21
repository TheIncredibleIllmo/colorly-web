import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '@/test/render';
import { NO_FILTERS } from '../lib/paintFilters';
import { PaintFilterBar } from './PaintFilterBar';

vi.mock('../api/useExploreBrands', () => ({ useExploreBrands: () => ({ data: [] }) }));
vi.mock('../api/useExploreBrand', () => ({ useExploreBrand: () => ({ data: undefined }) }));

describe('PaintFilterBar', () => {
  it('picks a color family', async () => {
    const onChange = vi.fn();
    renderWithIntl(<PaintFilterBar filters={NO_FILTERS} onChange={onChange} showBrand={false} />);

    await userEvent.click(screen.getByRole('button', { name: 'Blue' }));
    expect(onChange).toHaveBeenCalledWith({ ...NO_FILTERS, colorFamily: 'Blue' });
  });

  it('shows the chosen family pressed, and a second press clears it', async () => {
    const onChange = vi.fn();
    renderWithIntl(<PaintFilterBar filters={{ ...NO_FILTERS, colorFamily: 'Blue' }} onChange={onChange} showBrand={false} />);

    expect(screen.getByRole('button', { name: 'Blue' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Blue' }));
    expect(onChange).toHaveBeenCalledWith({ ...NO_FILTERS, colorFamily: undefined });
  });

  it('has a chip for paints with no color', async () => {
    const onChange = vi.fn();
    renderWithIntl(<PaintFilterBar filters={NO_FILTERS} onChange={onChange} showBrand={false} />);

    await userEvent.click(screen.getByRole('button', { name: 'No color' }));
    expect(onChange).toHaveBeenCalledWith({ ...NO_FILTERS, colorFamily: 'None' });
  });

  it('changes availability, and pressing the chosen one keeps it', async () => {
    const onChange = vi.fn();
    renderWithIntl(<PaintFilterBar filters={NO_FILTERS} onChange={onChange} showBrand={false} />);

    await userEvent.click(screen.getByRole('button', { name: 'Discontinued' }));
    expect(onChange).toHaveBeenCalledWith({ ...NO_FILTERS, availability: 'discontinued' });

    onChange.mockClear();
    await userEvent.click(screen.getByRole('button', { name: 'Any' }));
    expect(onChange).not.toHaveBeenCalled();
  });

  describe('the sort menu', () => {
    const open = async (ui: ReturnType<typeof PaintFilterBar>) => {
      renderWithIntl(ui);
      await userEvent.click(screen.getByRole('combobox', { name: 'Sort' }));
      await screen.findByRole('listbox'); // the menu opens a moment after the click
    };

    it('offers name, code and color next to the default order', async () => {
      await open(<PaintFilterBar filters={NO_FILTERS} onChange={vi.fn()} showBrand={false} />);

      for (const label of ['Sort: Catalog order', 'Sort: Name', 'Sort: Code', 'Sort: Color', 'Sort: Category']) {
        expect(screen.getByRole('option', { name: label })).toBeInTheDocument();
      }
    });

    it('does not offer Category once a category is chosen', async () => {
      await open(<PaintFilterBar filters={{ ...NO_FILTERS, category: 'Model Color' }} onChange={vi.fn()} showBrand={false} />);

      expect(screen.getByRole('option', { name: 'Sort: Name' })).toBeInTheDocument();
      expect(screen.queryByRole('option', { name: 'Sort: Category' })).not.toBeInTheDocument();
    });

    it.each([
      ['favorites', 'Sort: Recently saved'],
      ['existences', 'Sort: Recently added'],
    ] as const)('calls the default order of %s by when the paint was added', async (collection, label) => {
      await open(<PaintFilterBar filters={NO_FILTERS} onChange={vi.fn()} showBrand={false} collection={collection} />);

      expect(await screen.findByRole('option', { name: label })).toBeInTheDocument();
      expect(screen.queryByRole('option', { name: 'Sort: Catalog order' })).not.toBeInTheDocument();
    });

    it('calls the default order the best match while searching', async () => {
      await open(<PaintFilterBar filters={{ ...NO_FILTERS, q: 'blue' }} onChange={vi.fn()} showBrand={false} collection="favorites" />);

      expect(await screen.findByRole('option', { name: 'Sort: Best match' })).toBeInTheDocument();
    });

    it('chooses the code sort', async () => {
      const onChange = vi.fn();
      await open(<PaintFilterBar filters={NO_FILTERS} onChange={onChange} showBrand={false} />);

      await userEvent.click(screen.getByRole('option', { name: 'Sort: Code' }));
      expect(onChange).toHaveBeenCalledWith({ ...NO_FILTERS, sort: 'code' });
    });
  });

  it('has no text field unless the list gives it one', () => {
    renderWithIntl(<PaintFilterBar filters={NO_FILTERS} onChange={vi.fn()} showBrand={false} />);

    expect(screen.queryByTestId('paint-search-filter')).not.toBeInTheDocument();
  });

  it('puts the name or code search among the filters when the list gives one', async () => {
    const onChange = vi.fn();
    renderWithIntl(<PaintFilterBar filters={NO_FILTERS} onChange={vi.fn()} showBrand={false} search={{ value: '', onChange }} />);

    await userEvent.type(screen.getByTestId('paint-search-filter'), 'g');

    expect(onChange).toHaveBeenCalledWith('g');
  });
});
