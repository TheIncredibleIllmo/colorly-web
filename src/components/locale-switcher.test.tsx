import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { saveLocale } from '@/features/account/api/useAccount';
import { renderWithIntl } from '@/test/render';
import { LocaleSwitcher } from './locale-switcher';

const replace = vi.fn();
let status = 'unauthenticated';
vi.mock('next-auth/react', () => ({ useSession: () => ({ status }) }));
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams('brandId=1&q=azul') }));
vi.mock('@/i18n/navigation', () => ({
  usePathname: () => '/explore/paints',
  getPathname: ({ href, locale }: { href: string; locale: string }) => `/${locale}${href}`,
}));
vi.mock('@/features/account/api/useAccount', () => ({ saveLocale: vi.fn() }));

describe('LocaleSwitcher', () => {
  beforeEach(() => {
    replace.mockClear();
    vi.mocked(saveLocale).mockClear();
    status = 'unauthenticated';
    vi.stubGlobal('location', { ...window.location, replace });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('opens the same page and filters in the other language with a page load', async () => {
    renderWithIntl(<LocaleSwitcher />, 'en');

    await userEvent.click(screen.getByRole('button', { name: 'ES' }));

    expect(replace).toHaveBeenCalledWith('/es/explore/paints?brandId=1&q=azul');
    expect(saveLocale).not.toHaveBeenCalled(); // signed out: nothing to remember it on
  });

  it('remembers the language on the account when signed in', async () => {
    status = 'authenticated';
    renderWithIntl(<LocaleSwitcher />, 'en');

    await userEvent.click(screen.getByRole('button', { name: 'ES' }));

    expect(saveLocale).toHaveBeenCalledWith('es');
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/es/explore/paints?brandId=1&q=azul'));
  });

  it('waits for the account to save the language before reloading, so the request is not cancelled', async () => {
    status = 'authenticated';
    let finishSaving: () => void = () => {};
    vi.mocked(saveLocale).mockReturnValueOnce(new Promise<void>((resolve) => { finishSaving = resolve; }));
    renderWithIntl(<LocaleSwitcher />, 'en');

    await userEvent.click(screen.getByRole('button', { name: 'ES' }));
    expect(replace).not.toHaveBeenCalled();

    finishSaving();
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
  });

  it('does nothing when the language already showing is pressed', async () => {
    renderWithIntl(<LocaleSwitcher />, 'en');

    await userEvent.click(screen.getByRole('button', { name: 'EN' }));

    expect(replace).not.toHaveBeenCalled();
  });
});
