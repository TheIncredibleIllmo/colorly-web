import { describe, expect, it } from 'vitest';
import { assertNoTestSignInOnAzure } from './server-guard';

describe('assertNoTestSignInOnAzure', () => {
  it('stops the server on Azure when the test sign-in key is set', () => {
    expect(() => assertNoTestSignInOnAzure({ E2E_SIGNING_KEY: 'k', WEBSITE_SITE_NAME: 'app-web' })).toThrow('Azure');
  });

  it('allows the key on a laptop, and Azure without the key', () => {
    expect(() => assertNoTestSignInOnAzure({ E2E_SIGNING_KEY: 'k' })).not.toThrow();
    expect(() => assertNoTestSignInOnAzure({ WEBSITE_SITE_NAME: 'app-web' })).not.toThrow();
  });
});
