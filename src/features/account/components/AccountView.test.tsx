import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { renderWithIntl } from '@/test/render';
import { AccountView } from './AccountView';

const signOut = vi.fn();
vi.mock('next-auth/react', () => ({ getSession: vi.fn(), useSession: () => ({ data: { user: { name: 'Ana' } } }), signOut: (options: unknown) => signOut(options) }));
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));
vi.mock('@/components/locale-switcher', () => ({ LocaleSwitcher: () => null }));

const renderView = () => renderWithIntl(<QueryClientProvider client={new QueryClient()}><AccountView /></QueryClientProvider>);

describe('AccountView', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('erases the account only after DELETE is typed, then signs out', async () => {
    const del = vi.spyOn(apiClient, 'delete').mockResolvedValue({});
    renderView();
    await userEvent.click(screen.getByTestId('delete-account'));
    const confirm = screen.getByTestId('confirm-delete-account');
    expect(confirm).toBeDisabled();
    await userEvent.type(screen.getByTestId('delete-confirmation'), 'delete');
    expect(confirm).toBeDisabled();
    await userEvent.clear(screen.getByTestId('delete-confirmation'));
    await userEvent.type(screen.getByTestId('delete-confirmation'), 'DELETE');
    await userEvent.click(confirm);
    await waitFor(() => expect(del).toHaveBeenCalledWith('/users/me'));
    await waitFor(() => expect(signOut).toHaveBeenCalled());
  });

  it('refuses a photo of the wrong type without calling the API', async () => {
    const post = vi.spyOn(apiClient, 'post');
    renderView();
    await userEvent.upload(screen.getByTestId('photo-file'), new File(['x'.repeat(2000)], 'a.gif', { type: 'image/gif' }), { applyAccept: false });
    expect(await screen.findByTestId('photo-error')).toHaveTextContent('JPEG, PNG or WebP');
    expect(post).not.toHaveBeenCalled();
  });
});
