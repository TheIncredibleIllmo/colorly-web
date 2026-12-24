import axios, { type InternalAxiosRequestConfig, isAxiosError } from 'axios';
import { API_BASE_PATH, API_TIMEOUT_MS } from '@/config/constants';
import { accessToken, forgetAccessToken } from './access-token';
import type { components } from './api-types';

/** The API's schemas, generated from its OpenAPI document by `npm run api:types`. */
export type Schemas = components['schemas'];

// Every call goes straight to the .NET API, no BFF. See docs/state-management-strategy.md.
export const apiClient = axios.create({
  baseURL: `${process.env.NEXT_PUBLIC_API_URL ?? ''}${API_BASE_PATH}`,
  timeout: API_TIMEOUT_MS,
});

// Signed in: every call carries the access token. Signed out: catalog reads need none.
apiClient.interceptors.request.use(async (config) => {
  if (typeof window === 'undefined') return config;
  const token = await accessToken();
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  else config.headers.delete('Authorization');
  return config;
});

// 401 means the API did not run the call, so it is safe to ask for a fresh token and send it once more.
apiClient.interceptors.response.use(undefined, async (error: unknown) => {
  const config = isAxiosError(error) ? (error.config as (InternalAxiosRequestConfig & { sentAgain?: boolean }) | undefined) : undefined;
  if (typeof window === 'undefined' || !config || config.sentAgain || !isAxiosError(error) || error.response?.status !== 401) throw error;
  forgetAccessToken();
  if (!(await accessToken())) throw error;
  return apiClient.request({ ...config, sentAgain: true } as InternalAxiosRequestConfig);
});
