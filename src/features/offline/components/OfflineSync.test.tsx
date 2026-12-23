import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OFFLINE_SAVE_DELAY_MS } from '../constants';
import { type OfflineLists, readOfflineLists, saveOfflineLists } from '../lib/offlineLists';
import { OfflineSync } from './OfflineSync';

const useSession = vi.hoisted(() => vi.fn());
const getSession = vi.hoisted(() => vi.fn());
const get = vi.hoisted(() => vi.fn());
vi.mock('next-auth/react', () => ({ useSession, getSession }));
const watcher = vi.hoisted(() => ({ current: (response: unknown) => response }));
vi.mock('@/lib/api-client', () => ({
  apiClient: { get, interceptors: { response: { use: (fn: typeof watcher.current) => { watcher.current = fn; }, eject: () => {} } } },
}));

const saved = (userId: string): OfflineLists => ({ userId, savedAt: Date.now(), existences: [], shoppingList: [], favorites: [] });
const show = () => render(<QueryClientProvider client={new QueryClient()}><OfflineSync /></QueryClientProvider>);

describe('OfflineSync', () => {
  beforeEach(() => {
    localStorage.clear();
    getSession.mockResolvedValue({ user: {} });
    get.mockImplementation(async (path: string) => ({
      data: path === '/users/me' ? { id: 'u1' } : { total: 1, items: [{ paintId: 7, name: 'Red', brand: 'AK' }] },
    }));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  });

  it('saves the lists of the person who signed in, over those of somebody else', async () => {
    saveOfflineLists(saved('someone-else'));
    useSession.mockReturnValue({ status: 'authenticated', data: { user: {} } });
    show();
    await waitFor(() => expect(readOfflineLists()?.userId).toBe('u1'));
    expect(readOfflineLists()?.shoppingList).toHaveLength(1);
  });

  it('saves again after a list changed, and not after something else', async () => {
    useSession.mockReturnValue({ status: 'authenticated', data: { user: {} } });
    show();
    await waitFor(() => expect(readOfflineLists()).not.toBeNull());
    vi.useFakeTimers();
    get.mockClear();
    watcher.current({ config: { method: 'post', url: '/paints/match-color' } });
    await vi.advanceTimersByTimeAsync(OFFLINE_SAVE_DELAY_MS);
    expect(get).not.toHaveBeenCalled();
    watcher.current({ config: { method: 'put', url: '/users/me/shopping-list/7' } });
    await vi.advanceTimersByTimeAsync(OFFLINE_SAVE_DELAY_MS);
    expect(get).toHaveBeenCalledTimes(3);
  });

  it('saves nothing when the person signed out while it was reading', async () => {
    getSession.mockResolvedValue(null);
    useSession.mockReturnValue({ status: 'authenticated', data: { user: {} } });
    show();
    await waitFor(() => expect(getSession).toHaveBeenCalled());
    expect(readOfflineLists()).toBeNull();
  });

  it('removes the lists when the sign-in is over', async () => {
    saveOfflineLists(saved('u1'));
    useSession.mockReturnValue({ status: 'unauthenticated', data: null });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => null }));
    show();
    await waitFor(() => expect(readOfflineLists()).toBeNull());
  });

  it('keeps the lists when it only looks signed out because there is no connection', async () => {
    saveOfflineLists(saved('u1'));
    useSession.mockReturnValue({ status: 'unauthenticated', data: null });
    const fetch = vi.fn().mockRejectedValue(new TypeError('offline'));
    vi.stubGlobal('fetch', fetch);
    show();
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(readOfflineLists()?.userId).toBe('u1');
  });

  it('removes the lists when the sign-in can no longer be renewed', async () => {
    saveOfflineLists(saved('u1'));
    useSession.mockReturnValue({ status: 'authenticated', data: { user: {}, error: 'RefreshAccessTokenError' } });
    show();
    await waitFor(() => expect(readOfflineLists()).toBeNull());
  });
});
