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
});
