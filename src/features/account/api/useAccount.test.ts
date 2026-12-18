import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { saveLocale } from './useAccount';

vi.mock('next-auth/react', () => ({ getSession: vi.fn() }));

describe('saveLocale', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('sends the language to the API', async () => {
    const patch = vi.spyOn(apiClient, 'patch').mockResolvedValue({});
    await saveLocale('es');
    expect(patch).toHaveBeenCalledWith('/users/me/locale', { locale: 'es' });
  });

  it('does not throw when the API is down', async () => {
    vi.spyOn(apiClient, 'patch').mockRejectedValue(new Error('offline'));
    await expect(saveLocale('es')).resolves.toBeUndefined();
  });
});
