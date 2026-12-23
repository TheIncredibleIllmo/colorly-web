import { describe, expect, it } from 'vitest';
import type { ShoppingListItem } from '../types';
import { formatShoppingList } from './formatShoppingList';

const item = (overrides: Partial<ShoppingListItem>): ShoppingListItem => ({
  paintId: 1,
  name: 'Mephiston Red',
  nameEs: 'Rojo Mefistón',
  brand: 'Citadel',
  brandCode: '21-03',
  category: 'Base',
  finish: 'Matte',
  hexCode: '#9A1115',
  isDiscontinued: false,
  quantity: 1,
  addedAt: '2026-12-01T10:00:00Z',
  potsOwned: 0,
  isLow: false,
  ...overrides,
});

describe('formatShoppingList', () => {
  it('groups paints by brand with codes and counts above 1', () => {
    const text = formatShoppingList(
      [
        item({ paintId: 1, brand: 'Citadel', brandCode: '21-03', name: 'Mephiston Red', quantity: 2 }),
        item({ paintId: 2, brand: 'Citadel', brandCode: null, name: 'Abaddon Black', quantity: 1 }),
        item({ paintId: 3, brand: 'Vallejo', brandCode: '70.951', name: 'White', nameEs: 'Blanco', quantity: 3 }),
      ],
      'en',
    );

    expect(text).toBe([
      'Citadel',
      '- 21-03 Mephiston Red x2',
      '- Abaddon Black',
      '',
      'Vallejo',
      '- 70.951 White x3',
    ].join('\n'));
  });

  it('uses the Spanish paint name in the Spanish locale when present', () => {
    const text = formatShoppingList(
      [item({ brand: 'Vallejo', brandCode: '70.951', name: 'White', nameEs: 'Blanco', quantity: 2 })],
      'es',
    );

    expect(text).toBe('Vallejo\n- 70.951 Blanco x2');
  });
});
