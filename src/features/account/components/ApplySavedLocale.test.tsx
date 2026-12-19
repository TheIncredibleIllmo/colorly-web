import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { LOCALE_APPLIED_KEY } from '../constants';
import { ApplySavedLocale } from './ApplySavedLocale';

const replace = vi.fn();
const originalLocation = window.location;
let status = 'authenticated';
vi.mock('next-auth/react', () => ({ useSession: () => ({ status }) }));
vi.mock('next-intl', () => ({ useLocale: () => 'en' }));
vi.mock('@/i18n/navigation', () => ({ usePathname: () => '/explore', getPathname: ({ href, locale }: { href: string; locale: string }) => `/${locale}${href}` }));

const renderIt = () => render(<QueryClientProvider client={new QueryClient()}><ApplySavedLocale /></QueryClientProvider>);

describe('ApplySavedLocale', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    replace.mockClear();
    vi.stubGlobal('location', { ...originalLocation, search: '?brandId=1', replace });
    sessionStorage.clear();
    status = 'authenticated';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('switches to the saved language once after signing in, with a page load that keeps the filters', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: { preferredLocale: 'es' } });
    renderIt();
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/es/explore?brandId=1'));
    expect(sessionStorage.getItem(LOCALE_APPLIED_KEY)).toBe('1');
  });

  it('does nothing when it was already applied in this tab', async () => {
    sessionStorage.setItem(LOCALE_APPLIED_KEY, '1');
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: { preferredLocale: 'es' } });
    renderIt();
    await waitFor(() => expect(get).toHaveBeenCalled());
    expect(replace).not.toHaveBeenCalled();
  });

  it('does not ask the API when signed out, and forgets the flag', () => {
    status = 'unauthenticated';
    sessionStorage.setItem(LOCALE_APPLIED_KEY, '1');
    const get = vi.spyOn(apiClient, 'get');
    renderIt();
    expect(get).not.toHaveBeenCalled();
    expect(sessionStorage.getItem(LOCALE_APPLIED_KEY)).toBeNull();
  });
});
