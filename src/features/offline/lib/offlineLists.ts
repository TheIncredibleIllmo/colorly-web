import { apiClient } from '@/lib/api-client';
import { OFFLINE_MAX_AGE_MS, OFFLINE_MAX_ROWS, OFFLINE_PAGE_SIZE, OFFLINE_STORAGE_KEY } from '../constants';

/** A paint as the offline screen shows it. `quantity`: pots owned (Existences) or to buy (shopping list). */
export type OfflinePaint = {
  id: number;
  name: string;
  nameEs?: string | null;
  brand: string;
  brandCode?: string | null;
  hexCode?: string | null;
  quantity?: number;
};

export type OfflineLists = { userId: string; savedAt: number; existences: OfflinePaint[]; shoppingList: OfflinePaint[]; favorites: OfflinePaint[] };

type ApiPage = { total: number; items: (Omit<OfflinePaint, 'id'> & { id?: number; paintId?: number })[] };

async function readAll(path: string, signal: AbortSignal): Promise<OfflinePaint[]> {
  const rows: OfflinePaint[] = [];
  while (rows.length < OFFLINE_MAX_ROWS) {
    const { data } = await apiClient.get<ApiPage>(path, { params: { skip: rows.length, take: OFFLINE_PAGE_SIZE }, signal });
    rows.push(
      ...data.items.map(({ id, paintId, name, nameEs, brand, brandCode, hexCode, quantity }) => ({
        id: id ?? paintId ?? 0, name, nameEs, brand, brandCode, hexCode, quantity,
      })),
    );
    if (data.items.length === 0 || rows.length >= data.total) break;
  }
  return rows;
}

/** Reads the signed-in person's three lists from the API. Fails as a whole: a half list is worse than an older one. */
export async function fetchOfflineLists(userId: string, signal: AbortSignal): Promise<OfflineLists> {
  const existences = await readAll('/users/me/inventory', signal);
  const shoppingList = await readAll('/users/me/shopping-list', signal);
  const favorites = await readAll('/users/me/favorite-paints', signal);
  return { userId, savedAt: Date.now(), existences, shoppingList, favorites };
}

/** Keeps the lists on this device. A full or blocked storage only means there is nothing to read offline. */
export function saveOfflineLists(lists: OfflineLists): void {
  try {
    localStorage.setItem(OFFLINE_STORAGE_KEY, JSON.stringify(lists));
  } catch {
    clearOfflineLists();
  }
}

/** The saved lists, or null when there are none, they are too old or they cannot be read. */
export function readOfflineLists(now = Date.now()): OfflineLists | null {
  try {
    const saved = JSON.parse(localStorage.getItem(OFFLINE_STORAGE_KEY) ?? 'null') as OfflineLists | null;
    if (!saved) return null;
    const usable = Array.isArray(saved.existences) && Array.isArray(saved.shoppingList) && Array.isArray(saved.favorites);
    if (usable && now - saved.savedAt < OFFLINE_MAX_AGE_MS) return saved;
  } catch {
    // Not readable: dropped below.
  }
  clearOfflineLists();
  return null;
}

/** Called when the person signs out, their sign-in ends or someone else signs in. */
export function clearOfflineLists(): void {
  try {
    localStorage.removeItem(OFFLINE_STORAGE_KEY);
  } catch {
    // Storage is blocked, so nothing was saved either.
  }
}
