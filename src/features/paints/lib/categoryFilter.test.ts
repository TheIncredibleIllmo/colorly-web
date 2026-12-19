import { describe, expect, it } from 'vitest';
import { filterCategories } from './categoryFilter';

const categories = [{ name: 'Model Color' }, { name: 'Game Air' }, { name: 'Pintura Acrílica' }, { name: 'Mecha Color' }];

describe('filterCategories', () => {
  it('keeps every category when nothing is typed', () => {
    expect(filterCategories(categories, '')).toEqual(categories);
    expect(filterCategories(categories, '   ')).toEqual(categories);
  });

  it('matches part of a name, ignoring case', () => {
    expect(filterCategories(categories, 'COLOR').map((c) => c.name)).toEqual(['Model Color', 'Mecha Color']);
  });

  it('ignores accents on either side', () => {
    expect(filterCategories(categories, 'acrilica').map((c) => c.name)).toEqual(['Pintura Acrílica']);
    expect(filterCategories(categories, 'acrílica').map((c) => c.name)).toEqual(['Pintura Acrílica']);
  });

  it('finds nothing when no name contains the text', () => {
    expect(filterCategories(categories, 'xyz')).toEqual([]);
  });
});
