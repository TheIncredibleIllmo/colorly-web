import axios from 'axios';
import { API_BASE_PATH, API_TIMEOUT_MS } from '@/config/constants';
import type { components } from './api-types';

/** The API's schemas, generated from its OpenAPI document by `npm run api:types`. */
export type Schemas = components['schemas'];

// Every call goes straight to the .NET API, no BFF. See docs/state-management-strategy.md.
// Sign-in, and the bearer token interceptor with it, comes with next-auth.
export const apiClient = axios.create({
  baseURL: `${process.env.NEXT_PUBLIC_API_URL ?? ''}${API_BASE_PATH}`,
  timeout: API_TIMEOUT_MS,
});
