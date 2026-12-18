import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { LOCALE_APPLIED_KEY } from '../constants';
import { ApplySavedLocale } from './ApplySavedLocale';

const replace = vi.fn();
let status = 'authenticated';
vi.mock('next-auth/react', () => ({ useSession: () => ({ status }) }));
vi.mock('next-intl', () => ({ useLocale: () => 'en' }));
vi.mock('@/i18n/navigation', () => ({ usePathname: () => '/explore', useRouter: () => ({ replace }) }));

const renderIt = () => render(<QueryClientProvider client={new QueryClient()}><ApplySavedLocale /></QueryClientProvider>);

describe('ApplySavedLocale', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    replace.mockClear();
    sessionStorage.clear();
    status = 'authenticated';
  });

  it('switches to the saved language once after signing in', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: { preferredLocale: 'es' } });
    renderIt();
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/explore', { locale: 'es' }));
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
