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

const serveUsers = (all: ReturnType<typeof user>[], options?: { countFails?: boolean }) =>
  vi.spyOn(apiClient, 'get').mockImplementation(async (url: string, config?: { params?: unknown }) => {
    const { q, skip = 0, take = ADMIN_PAGE_SIZE + 1 } = (config?.params ?? {}) as { q?: string; skip?: number; take?: number };
    const matched = q ? all.filter((entry) => entry.username.includes(q) || entry.email.includes(q)) : all;
    if (url === '/admin/users/count') {
      if (options?.countFails) throw new Error('count failed');
      return { data: { total: matched.length } };
    }
    return { data: matched.slice(skip, skip + take) };
  });

const renderTab = (users: ReturnType<typeof user>[], options?: { countFails?: boolean }) => {
  const get = serveUsers(users, options);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  renderWithIntl(<QueryClientProvider client={client}><UsersTab /></QueryClientProvider>);
  return get;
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

  it('says so when nobody matches and shows Page 1 of 1 with both buttons disabled', async () => {
    renderTab([]);
    expect(await screen.findByTestId('users-empty')).toBeInTheDocument();
    expect(await screen.findByText('Page 1 of 1')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('computes total pages from GET /admin/users/count and navigates across pages', async () => {
    const all = Array.from({ length: ADMIN_PAGE_SIZE * 2 + 5 }, (_, index) => user({ id: `u${index}`, username: `person${index}` }));
    const get = renderTab(all);

    await screen.findByText('person0');
    expect(await screen.findByText('Page 1 of 3')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
    expect(screen.getAllByTestId('user-status')).toHaveLength(ADMIN_PAGE_SIZE);

    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await screen.findByText(`person${ADMIN_PAGE_SIZE}`);
    expect(screen.getByTestId('pagination-status')).toHaveTextContent('Page 2 of 3');
    expect(screen.getByRole('button', { name: 'Previous' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
    expect(get).toHaveBeenCalledWith('/admin/users', expect.objectContaining({ params: expect.objectContaining({ skip: ADMIN_PAGE_SIZE }) }));

    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await screen.findByText(`person${ADMIN_PAGE_SIZE * 2}`);
    expect(screen.getByTestId('pagination-status')).toHaveTextContent('Page 3 of 3');
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Previous' }));
    await screen.findByText(`person${ADMIN_PAGE_SIZE}`);
    expect(screen.getByTestId('pagination-status')).toHaveTextContent('Page 2 of 3');
  });

  it('turns Next off on a page that is exactly full when nobody follows it', async () => {
    renderTab(Array.from({ length: ADMIN_PAGE_SIZE }, (_, index) => user({ id: `u${index}`, username: `person${index}` })));
    await screen.findByText('person0');
    expect(await screen.findByText('Page 1 of 1')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('passes the search query to /admin/users/count and resets back to page 1', async () => {
    const all = Array.from({ length: ADMIN_PAGE_SIZE + 2 }, (_, index) => user({ id: `u${index}`, username: index === 0 ? 'special-ana' : `person${index}` }));
    const get = renderTab(all);

    await screen.findByText('special-ana');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByText('Page 2 of 2')).toBeInTheDocument();

    await userEvent.type(screen.getByTestId('users-search'), 'special');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(await screen.findByText('Page 1 of 1')).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith('/admin/users/count', expect.objectContaining({ params: { q: 'special' } }));
  });

  it('falls back to "Page X" with Next enabled when the count request fails', async () => {
    renderTab(Array.from({ length: ADMIN_PAGE_SIZE + 1 }, (_, index) => user({ id: `u${index}`, username: `person${index}` })), { countFails: true });
    await screen.findByText('person0');

    expect(screen.getByTestId('pagination-status')).toHaveTextContent('Page 1');
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
  });
});
