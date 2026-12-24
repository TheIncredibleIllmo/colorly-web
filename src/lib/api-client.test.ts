import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import type { Session } from 'next-auth';
import { getSession } from 'next-auth/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { forgetAccessToken, rememberSession } from './access-token';
import { apiClient } from './api-client';

vi.mock('next-auth/react', () => ({ getSession: vi.fn() }));

const tokenFor = (seconds: number) => `x.${btoa(JSON.stringify({ exp: Date.now() / 1000 + seconds }))}.y`;
const session = (accessToken?: string, error?: Session['error']) => ({ accessToken, error }) as Session;

/** Stands in for the API: remembers the Authorization header of each call and refuses the tokens in `refused`. */
function fakeApi(refused: string[] = []) {
  const sent: (string | undefined)[] = [];
  apiClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    const token = config.headers.get('Authorization') as string | undefined;
    sent.push(token);
    const status = refused.some((value) => token === `Bearer ${value}`) ? 401 : 200;
    const response = { status, data: {}, headers: {}, config, statusText: '' } as AxiosResponse;
    if (status === 401) throw new AxiosError('401', 'ERR_BAD_REQUEST', config, null, response);
    return response;
  };
  return sent;
}

describe('the API client', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    forgetAccessToken();
  });

  it('asks for the session once, not before every call', async () => {
    const token = tokenFor(3600);
    vi.mocked(getSession).mockResolvedValue(session(token));
    const sent = fakeApi();

    await Promise.all([apiClient.get('/a'), apiClient.get('/b')]);
    await apiClient.get('/c');

    expect(sent).toEqual(Array(3).fill(`Bearer ${token}`));
    expect(getSession).toHaveBeenCalledTimes(1);
  });

  it('asks again when the token is about to end', async () => {
    vi.mocked(getSession).mockResolvedValue(session(tokenFor(3600)));
    rememberSession(session(tokenFor(30)));
    fakeApi();

    await apiClient.get('/a');

    expect(getSession).toHaveBeenCalledTimes(1);
  });

  it('sends no token when signed out or when the sign-in could not be renewed', async () => {
    const sent = fakeApi();
    rememberSession(null);
    await apiClient.get('/a');
    rememberSession(session(tokenFor(3600), 'RefreshAccessTokenError'));
    await apiClient.get('/b');

    expect(sent).toEqual([undefined, undefined]);
    expect(getSession).not.toHaveBeenCalled();
  });

  it('gets a fresh token and sends the call once more after a 401, then gives up', async () => {
    const [old, fresh] = [tokenFor(3600), tokenFor(3601)];
    rememberSession(session(old));
    vi.mocked(getSession).mockResolvedValue(session(fresh));

    const sent = fakeApi([old]);
    await apiClient.get('/a');
    expect(sent).toEqual([`Bearer ${old}`, `Bearer ${fresh}`]);

    const refused = fakeApi([fresh]);
    await expect(apiClient.get('/b')).rejects.toMatchObject({ response: { status: 401 } });
    expect(refused).toHaveLength(2);
  });
});
