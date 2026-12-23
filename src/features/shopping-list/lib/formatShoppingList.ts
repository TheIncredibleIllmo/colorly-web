import { paintName } from '@/features/paints/lib/display';
import type { ShoppingListItem } from '../types';

/**
 * Formats the shopping list as plain text grouped by brand in the order received, e.g.:
 * Citadel
 * - 21-03 Mephiston Red x2
 */
export function formatShoppingList(items: readonly ShoppingListItem[], locale: string): string {
  const groups = new Map<string, ShoppingListItem[]>();
  for (const item of items) {
    const existing = groups.get(item.brand);
    if (existing) existing.push(item);
    else groups.set(item.brand, [item]);
  }
  return Array.from(groups.entries())
    .map(([brand, rows]) => {
      const lines = rows.map((item) => {
        const label = [item.brandCode, paintName(item, locale)].filter(Boolean).join(' ');
        return item.quantity > 1 ? `- ${label} x${item.quantity}` : `- ${label}`;
      });
      return [brand, ...lines].join('\n');
    })
    .join('\n\n');
}
