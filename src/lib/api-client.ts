import axios from 'axios';
import { getSession } from 'next-auth/react';
import { API_BASE_PATH, API_TIMEOUT_MS } from '@/config/constants';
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
  const session = await getSession();
  if (session?.accessToken && !session.error) config.headers.set('Authorization', `Bearer ${session.accessToken}`);
  return config;
});
