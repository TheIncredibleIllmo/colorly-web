import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { waitFor } from '@testing-library/react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '@/test/render';
import { QueryErrorToast, READ_ERROR_TOAST_ID } from './query-error-toast';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const ERROR_TEXT = 'This could not be loaded. Check your connection and try again.';

function Read({ fail }: { fail: boolean }) {
  useQuery({ queryKey: ['read'], queryFn: () => (fail ? Promise.reject(new Error('timeout')) : Promise.resolve(1)) });
  return null;
}

const view = (fail: boolean) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderWithIntl(
    <QueryClientProvider client={client}>
      <QueryErrorToast />
      <Read fail={fail} />
    </QueryClientProvider>,
  );
};

describe('QueryErrorToast', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows one red toast when a read fails, such as a timeout', async () => {
    view(true);

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(ERROR_TEXT, { id: READ_ERROR_TOAST_ID }));
    expect(toast.error).toHaveBeenCalledTimes(1);
  });

  it('shows nothing when the read succeeds', async () => {
    view(false);

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(toast.error).not.toHaveBeenCalled();
  });
});
