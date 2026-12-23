import { describe, expect, it, vi } from 'vitest';
import { singleFlight } from './single-flight';

describe('singleFlight', () => {
  it('runs once for the same key at the same time, and again later', async () => {
    const work = vi.fn(async () => 'token');
    expect(await Promise.all([singleFlight('a', work), singleFlight('a', work)])).toEqual(['token', 'token']);
    expect(work).toHaveBeenCalledTimes(1);

    await singleFlight('a', work);
    expect(work).toHaveBeenCalledTimes(2);
  });

  it('never gives one person the result of another', async () => {
    const results = await Promise.all([singleFlight('refresh-ana', async () => 'ana'), singleFlight('refresh-bob', async () => 'bob')]);
    expect(results).toEqual(['ana', 'bob']);
  });

  it('forgets a run that failed', async () => {
    await expect(singleFlight('a', async () => { throw new Error('no'); })).rejects.toThrow('no');
    expect(await singleFlight('a', async () => 'ok')).toBe('ok');
  });
});
