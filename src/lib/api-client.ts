import axios from 'axios';
import type { components } from './api-types';

/** The API's schemas, generated from its OpenAPI document by `npm run api:types`. */
export type Schemas = components['schemas'];

// Every call goes straight to the .NET API, no BFF. See docs/frontend/state-management-strategy.md.
// Sign-in, and the bearer token interceptor with it, comes with next-auth.
export const apiClient = axios.create({
  baseURL: `${process.env.NEXT_PUBLIC_API_URL ?? ''}/api/v1`,
  timeout: 15_000,
});
