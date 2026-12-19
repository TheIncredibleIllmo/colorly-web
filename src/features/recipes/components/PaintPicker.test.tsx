import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '@/test/render';
import { PaintPicker } from './PaintPicker';

const paint = (id: number, name: string) => ({ id, name, nameEs: null, brand: 'Vallejo', brandCode: `70.${id}`, category: 'Model Color', finish: null, hexCode: '#336699', isDiscontinued: false });
const page = (...items: ReturnType<typeof paint>[]) => ({ isSuccess: true, data: { pages: [{ items, total: items.length }] } });

const search = vi.hoisted(() => vi.fn());
const collection = vi.hoisted(() => vi.fn());
vi.mock('@/features/paints/api/useSearchPaints', () => ({ useSearchPaints: search }));
vi.mock('@/features/paints/api/usePaintCollection', () => ({ usePaintCollection: collection }));
vi.mock('@/features/paints/hooks/useDebouncedValue', () => ({ useDebouncedValue: (value: unknown) => value }));

const idle = { isSuccess: false, data: undefined };

beforeEach(() => {
  search.mockReset().mockReturnValue(page(paint(1, 'Bone White'), paint(2, 'Skin Tone')));
  collection.mockReset().mockImplementation((kind: string) => (kind === 'existences' ? page(paint(3, 'Owned Red')) : page(paint(4, 'Loved Blue'))));
});

describe('PaintPicker', () => {
  it('looks in the whole catalog first, and shows paints only once something is typed', async () => {
    renderWithIntl(<PaintPicker onPick={vi.fn()} />);
    expect(screen.queryByTestId('picker-option')).not.toBeInTheDocument();

    await userEvent.type(screen.getByTestId('picker-search'), 'bone');

    expect(screen.getAllByTestId('picker-option')).toHaveLength(2);
    expect(search).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'bone' }), true);
  });

  it('can look only in your Existences, and shows them before anything is typed', async () => {
    renderWithIntl(<PaintPicker onPick={vi.fn()} />);

    await userEvent.click(screen.getByTestId('picker-scope-existences'));

    expect(screen.getAllByTestId('picker-option')).toHaveLength(1);
    expect(screen.getByTestId('picker-option')).toHaveTextContent('Owned Red');
    expect(search).toHaveBeenLastCalledWith(expect.anything(), false); // the whole catalog is not read meanwhile
    expect(collection).toHaveBeenCalledWith('existences', expect.anything(), true);
    expect(collection).toHaveBeenCalledWith('favorites', expect.anything(), false);
  });

  it('can look only in your favorites', async () => {
    renderWithIntl(<PaintPicker onPick={vi.fn()} />);

    await userEvent.click(screen.getByTestId('picker-scope-favorites'));

    expect(screen.getByTestId('picker-option')).toHaveTextContent('Loved Blue');
  });

  it('says which list is empty', async () => {
    collection.mockReturnValue({ ...idle, isSuccess: true, data: { pages: [{ items: [], total: 0 }] } });
    renderWithIntl(<PaintPicker onPick={vi.fn()} />);

    await userEvent.click(screen.getByTestId('picker-scope-favorites'));

    expect(screen.getByTestId('picker-empty')).toHaveTextContent('No paint in your favorites matches.');
  });

  it('hands the chosen paint over', async () => {
    const onPick = vi.fn();
    renderWithIntl(<PaintPicker onPick={onPick} />);
    await userEvent.click(screen.getByTestId('picker-scope-existences'));

    await userEvent.click(screen.getByTestId('picker-option'));

    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ id: 3, name: 'Owned Red' }));
  });
});
