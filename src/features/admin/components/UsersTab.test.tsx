import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { renderWithIntl } from '@/test/render';
import { ADMIN_PAGE_SIZE } from '@/config/constants';
import { UsersTab } from './UsersTab';

vi.mock('next-auth/react', () => ({ getSession: vi.fn() }));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const user = (over: object) => ({ id: 'u1', username: 'ana', email: 'ana@example.com', role: 'Painter', isDeleted: false, isErased: false, createdAt: '2026-01-01T00:00:00Z', ...over });

const renderTab = (users: object[]) => {
  vi.spyOn(apiClient, 'get').mockResolvedValue({ data: users });
  return renderWithIntl(<QueryClientProvider client={new QueryClient()}><UsersTab /></QueryClientProvider>);
};

describe('UsersTab', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('lets an Admin suspend a painter only after a confirmation', async () => {
    const del = vi.spyOn(apiClient, 'delete').mockResolvedValue({});
    renderTab([user({})]);
    await userEvent.click(await screen.findByTestId('suspend-user'));
    expect(del).not.toHaveBeenCalled();
    await userEvent.click(screen.getByTestId('confirm-suspend'));
    await waitFor(() => expect(del).toHaveBeenCalledWith('/admin/users/u1'));
  });

  it('offers no suspend on an Admin, Restore on a suspended person, and nothing on an erased one', async () => {
    renderTab([user({ id: 'a', username: 'boss', role: 'Admin' }), user({ id: 's', username: 'sam', isDeleted: true }), user({ id: 'e', username: 'eve', isDeleted: true, isErased: true })]);
    await screen.findByText('boss');
    expect(screen.queryAllByTestId('suspend-user')).toHaveLength(0);
    expect(screen.getAllByTestId('restore-user')).toHaveLength(1);
    expect(screen.getAllByTestId('user-status').map((badge) => badge.textContent)).toEqual(['Active', 'Suspended', 'Erased']);
  });

  it('says so when nobody matches', async () => {
    renderTab([]);
    expect(await screen.findByTestId('users-empty')).toBeInTheDocument();
  });

  it('asks for one person more than a page, to know whether another page follows', async () => {
    renderTab([user({})]);
    await screen.findByText('ana');
    expect(vi.mocked(apiClient.get)).toHaveBeenCalledWith('/admin/users', expect.objectContaining({ params: expect.objectContaining({ skip: 0, take: ADMIN_PAGE_SIZE + 1 }) }));
  });

  it('turns Next off on a page that is exactly full when nobody follows it', async () => {
    renderTab(Array.from({ length: ADMIN_PAGE_SIZE }, (_, index) => user({ id: `u${index}`, username: `person${index}` })));
    await screen.findByText('person0');
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('turns Next on, and shows only a page, when someone follows', async () => {
    renderTab(Array.from({ length: ADMIN_PAGE_SIZE + 1 }, (_, index) => user({ id: `u${index}`, username: `person${index}` })));
    await screen.findByText('person0');
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
    expect(screen.queryByText(`person${ADMIN_PAGE_SIZE}`)).not.toBeInTheDocument();
    expect(screen.getAllByTestId('user-status')).toHaveLength(ADMIN_PAGE_SIZE);
  });
});
