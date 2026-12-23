import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '@/test/render';
import { trackException } from '@/lib/telemetry';
import CatchAllPage from './[...rest]/page';
import LocaleError from './error';
import NotFound from './not-found';

const notFoundMock = vi.hoisted(() => vi.fn(() => { throw new Error('NEXT_NOT_FOUND'); }));
vi.mock('next/navigation', () => ({ notFound: notFoundMock }));
vi.mock('@/lib/telemetry', () => ({ trackException: vi.fn() }));
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => <a href={href} {...props}>{children}</a>,
}));

describe('LocaleError', () => {
  beforeEach(() => vi.clearAllMocks());

  it('reports the error through telemetry and lets the visitor retry or return to Explore', async () => {
    const retry = vi.fn();
    const boom = new Error('render crashed');
    renderWithIntl(<LocaleError error={boom} retry={retry} />);

    expect(trackException).toHaveBeenCalledWith(boom);
    expect(screen.getByTestId('error-explore')).toHaveAttribute('href', '/explore');
    expect(screen.getByTestId('error-explore')).toHaveTextContent('Go to Explore');

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('wraps non-Error throws before reporting them', () => {
    renderWithIntl(<LocaleError error="plain failure" reset={vi.fn()} />);

    expect(trackException).toHaveBeenCalledWith(expect.objectContaining({ message: 'plain failure' }));
  });
});

describe('NotFound and catch-all route', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders localized copy and a link to Explore in English and Spanish', () => {
    const { unmount } = renderWithIntl(<NotFound />, 'en');
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to Explore' })).toHaveAttribute('href', '/explore');
    unmount();

    renderWithIntl(<NotFound />, 'es');
    expect(screen.getByRole('heading', { name: 'Página no encontrada' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir a Explorar' })).toHaveAttribute('href', '/explore');
  });

  it('triggers notFound() for unknown paths under a locale', () => {
    expect(() => CatchAllPage()).toThrow('NEXT_NOT_FOUND');
    expect(notFoundMock).toHaveBeenCalledTimes(1);
  });
});
