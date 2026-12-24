import { AxiosError, type AxiosResponse } from 'axios';
import { describe, expect, it } from 'vitest';
import { shouldRetryRead } from './query-client';

const answered = (status: number) => new AxiosError('failed', 'ERR', undefined, undefined, { status } as AxiosResponse);
const timedOut = new AxiosError('timeout', 'ECONNABORTED');
const noConnection = new AxiosError('Network Error', 'ERR_NETWORK');

describe('shouldRetryRead', () => {
  it('asks twice more after a lost connection or a server error', () => {
    for (const error of [noConnection, answered(500), answered(503)]) {
      expect([0, 1, 2].map((failures) => shouldRetryRead(failures, error))).toEqual([true, true, false]);
    }
  });

  it('asks once more after a timeout', () => {
    expect([0, 1].map((failures) => shouldRetryRead(failures, timedOut))).toEqual([true, false]);
  });

  it('does not ask again when the answer will be the same', () => {
    for (const error of [answered(400), answered(401), answered(404), answered(429), new Error('a bug')]) {
      expect(shouldRetryRead(0, error)).toBe(false);
    }
  });
});
