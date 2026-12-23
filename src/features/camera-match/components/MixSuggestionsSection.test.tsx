import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, AxiosHeaders } from 'axios';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import { renderWithIntl } from '@/test/render';
import { MixSuggestionsSection } from './MixSuggestionsSection';

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...props }: { href: string; children: ReactNode }) => <a href={href} {...props}>{children}</a>,
}));

const renderMix = () =>
  renderWithIntl(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MixSuggestionsSection color={{ r: 160, g: 30, b: 40 }} />
    </QueryClientProvider>,
  );

describe('MixSuggestionsSection', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('does not call POST /paints/suggest-mixes until the button is pressed, then shows mixes and Save as recipe', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: {
        single: { paintId: 1, brand: 'Citadel', name: 'Mephiston Red', hexCode: '#9A1115', isDiscontinued: false, deltaE: 4.5, confidence: 88, matchQuality: 'GoodMatch' },
        mixes: [
          {
            paints: [
              { paintId: 1, brand: 'Citadel', brandCode: '21-03', name: 'Mephiston Red', nameEs: null, hexCode: '#9A1115', parts: 2, ratio: 0.67 },
              { paintId: 2, brand: 'Citadel', brandCode: '21-25', name: 'Abaddon Black', nameEs: null, hexCode: '#231F20', parts: 1, ratio: 0.33 },
            ],
            resultHex: '#7A161A',
            deltaE: 1.8,
          },
        ],
      },
    });

    renderMix();
    expect(post).not.toHaveBeenCalled();
    expect(screen.getByTestId('mix-estimate-note')).toHaveTextContent(/estimate/i);

    await userEvent.click(screen.getByTestId('suggest-mixes-button'));

    await waitFor(() => expect(post).toHaveBeenCalledWith('/paints/suggest-mixes', { r: 160, g: 30, b: 40 }));
    const mixRow = await screen.findByTestId('suggested-mix');
    expect(mixRow).toHaveTextContent('2 parts Mephiston Red + 1 part Abaddon Black');
    expect(screen.getByTestId('mix-save-recipe')).toHaveAttribute('href', '/recipes/new?paintId=1:0.67,2:0.33');
  });

  it('says the single paint alone is closest when mixes is empty and single is present', async () => {
    vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: {
        single: { paintId: 1, brand: 'Citadel', name: 'Mephiston Red', hexCode: '#9A1115', isDiscontinued: false, deltaE: 1.1, confidence: 97, matchQuality: 'ExcellentMatch' },
        mixes: [],
      },
    });

    renderMix();
    await userEvent.click(screen.getByTestId('suggest-mixes-button'));

    expect(await screen.findByTestId('mix-single-closest')).toHaveTextContent('Mephiston Red (Citadel) alone is already your closest match.');
  });

  it('explains when Existences have no paints with a color yet and links to Existences', async () => {
    vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { single: null, mixes: [] } });

    renderMix();
    await userEvent.click(screen.getByTestId('suggest-mixes-button'));

    const empty = await screen.findByTestId('mix-no-owned');
    expect(empty).toHaveTextContent('Your Existences have no paints with a color yet.');
    expect(screen.getByRole('link', { name: 'Go to Existences' })).toHaveAttribute('href', '/existences');
  });

  it('tells the person to wait a moment on a 429 rate-limit response', async () => {
    const error = new AxiosError('Too many requests', 'ERR_BAD_REQUEST', undefined, undefined, {
      status: 429, statusText: 'Too Many Requests', headers: new AxiosHeaders(), config: { headers: new AxiosHeaders() }, data: {},
    });
    vi.spyOn(apiClient, 'post').mockRejectedValue(error);

    renderMix();
    await userEvent.click(screen.getByTestId('suggest-mixes-button'));

    expect(await screen.findByTestId('mix-error')).toHaveTextContent(/wait a moment/i);
  });
});
