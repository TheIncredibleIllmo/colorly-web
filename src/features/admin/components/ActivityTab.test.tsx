import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ADMIN_PAGE_SIZE } from '@/config/constants';
import { apiClient } from '@/lib/api-client';
import { renderWithIntl } from '@/test/render';
import { ActivityTab } from './ActivityTab';

vi.mock('next-auth/react', () => ({ getSession: vi.fn() }));

const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();

const renderTab = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderWithIntl(
    <QueryClientProvider client={client}>
      <ActivityTab />
    </QueryClientProvider>,
  );
};

describe('ActivityTab', () => {
  afterEach(() => vi.restoreAllMocks());

  it('renders relative time with full date title, readable or raw action names, deleted accounts, and status badges', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: {
        total: 3,
        items: [
          { id: 1, occurredAt: hourAgo, userId: 'u1', username: 'alice', action: 'AssignRole', path: '/api/v1/admin/users/u2/role', statusCode: 204 },
          { id: 2, occurredAt: hourAgo, userId: 'u2', username: null, action: 'DeletePaints', path: '/api/v1/admin/paints/delete', statusCode: 400 },
          { id: 3, occurredAt: hourAgo, userId: 'u3', username: 'bob', action: 'BrandNewEndpoint', path: '/api/v1/admin/other', statusCode: 500 },
        ],
      },
    });

    renderTab();

    const rows = await screen.findAllByTestId('activity-row');
    expect(rows).toHaveLength(3);
    expect(screen.getAllByTestId('activity-card')).toHaveLength(3);

    expect(screen.getAllByTestId('activity-row-who').map((el) => el.textContent)).toEqual([
      'alice',
      'Deleted account',
      'bob',
    ]);
    expect(screen.getAllByTestId('activity-row-what')[0]).toHaveTextContent('Changed user role');
    expect(screen.getAllByTestId('activity-row-what')[1]).toHaveTextContent('Deleted paints');
    expect(screen.getAllByTestId('activity-row-what')[2]).toHaveTextContent('BrandNewEndpoint');
    expect(screen.getAllByTestId('activity-row-outcome').map((el) => el.textContent)).toEqual([
      'Done',
      'Refused',
      'Failed',
    ]);

    const firstTime = screen.getAllByTestId('activity-row-time')[0];
    expect(firstTime).toHaveTextContent('1 hour ago');
    expect(firstTime.getAttribute('title')).toBeTruthy();
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('paginates with skip and take using ADMIN_PAGE_SIZE', async () => {
    const get = vi.spyOn(apiClient, 'get').mockImplementation(async (_url, config) => {
      const { skip = 0 } = (config?.params ?? {}) as { skip?: number };
      return {
        data: {
          total: ADMIN_PAGE_SIZE + 2,
          items: [
            { id: skip + 1, occurredAt: hourAgo, userId: 'u1', username: `admin-${skip}`, action: 'CreateBrand', path: '/api/v1/admin/brands', statusCode: 201 },
          ],
        },
      };
    });

    renderTab();

    expect(await screen.findByText('Page 1 of 2')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByText('Page 2 of 2')).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith('/admin/actions', expect.objectContaining({
      params: { skip: ADMIN_PAGE_SIZE, take: ADMIN_PAGE_SIZE },
    }));
  });

  it('shows an empty message when there is no activity yet', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: { total: 0, items: [] } });
    renderTab();

    expect(await screen.findByTestId('activity-empty')).toBeInTheDocument();
  });
});
