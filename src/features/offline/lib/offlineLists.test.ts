import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { OFFLINE_MAX_AGE_MS, OFFLINE_STORAGE_KEY } from '../constants';
import { clearOfflineLists, fetchOfflineLists, type OfflineLists, readOfflineLists, saveOfflineLists } from './offlineLists';

vi.mock('@/lib/api-client', () => ({ apiClient: { get: vi.fn() } }));
const get = vi.mocked(apiClient.get);

const lists: OfflineLists = { userId: 'u1', savedAt: 1_000, existences: [], shoppingList: [], favorites: [{ id: 1, name: 'Red', brand: 'Vallejo' }] };

describe('offlineLists', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.resetAllMocks());

  it('reads back what was saved', () => {
    saveOfflineLists(lists);
    expect(readOfflineLists(2_000)).toEqual(lists);
  });

  it('has nothing after a sign-out', () => {
    saveOfflineLists(lists);
    clearOfflineLists();
    expect(readOfflineLists(2_000)).toBeNull();
  });

  it('throws away lists that are too old', () => {
    saveOfflineLists(lists);
    expect(readOfflineLists(1_000 + OFFLINE_MAX_AGE_MS)).toBeNull();
    expect(localStorage.getItem(OFFLINE_STORAGE_KEY)).toBeNull();
  });

  it.each(['not json', '{"userId":"u1","savedAt":1000}'])('throws away what it cannot read: %s', (text) => {
    localStorage.setItem(OFFLINE_STORAGE_KEY, text);
    expect(readOfflineLists(2_000)).toBeNull();
    expect(localStorage.getItem(OFFLINE_STORAGE_KEY)).toBeNull();
  });

  it('keeps nothing when the storage is full', () => {
    saveOfflineLists(lists);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    saveOfflineLists({ ...lists, userId: 'u2' });
    expect(readOfflineLists(2_000)).toBeNull();
  });

  it('reads every page of each list and keeps only what the screen shows', async () => {
    const paint = (id: number) => ({ name: `Paint ${id}`, brand: 'AK', isDiscontinued: false });
    get.mockImplementation(async (path, config) => {
      if (path !== '/users/me/inventory') return { data: { total: 0, items: [] } };
      const skip = (config?.params as { skip: number }).skip;
      return { data: { total: 101, items: Array.from({ length: Math.min(100, 101 - skip) }, (_, i) => ({ ...paint(skip + i), paintId: skip + i, quantity: 2 })) } };
    });

    const read = await fetchOfflineLists('u1', new AbortController().signal);

    expect(read.existences).toHaveLength(101);
    expect(read.existences[100]).toEqual({ id: 100, name: 'Paint 100', brand: 'AK', quantity: 2 });
    expect(read.shoppingList).toEqual([]);
  });
});
