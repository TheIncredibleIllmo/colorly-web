import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { renderWithIntl } from '@/test/render';
import { QuantityStepper } from './QuantityStepper';

vi.mock('next-auth/react', () => ({ getSession: vi.fn() }));
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));

const renderStepper = (quantity: number) =>
  renderWithIntl(
    <QueryClientProvider client={new QueryClient()}>
      <QuantityStepper paintId={7} name="White" quantity={quantity} />
    </QueryClientProvider>,
  );

describe('QuantityStepper', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('shows the count and asks the API for one more pot', async () => {
    const put = vi.spyOn(apiClient, 'put').mockResolvedValue({});
    renderStepper(2);
    expect(screen.getByTestId('quantity-value')).toHaveTextContent('2');

    await userEvent.click(screen.getByRole('button', { name: 'One more pot' }));

    await waitFor(() => expect(put).toHaveBeenCalledWith('/users/me/inventory/7', null, { params: { quantity: 3 } }));
  });

  it('cannot go below one pot', () => {
    renderStepper(1);
    expect(screen.getByRole('button', { name: 'One less pot' })).toBeDisabled();
  });

  it('cannot go above 999', () => {
    renderStepper(999);
    expect(screen.getByRole('button', { name: 'One more pot' })).toBeDisabled();
  });
});
