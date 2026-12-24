import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '@/test/render';
import { HandOffCard } from './HandOffCard';

vi.mock('@/i18n/navigation', () => ({ Link: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a> }));

describe('HandOffCard', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('points the QR code at the address of this tab by default', () => {
    renderWithIntl(<HandOffCard />, 'es');

    expect(screen.getByTestId('match-qr')).toHaveAttribute('aria-label', expect.stringContaining(`${window.location.origin}/es/match`));
  });

  it('points the QR code at NEXT_PUBLIC_APP_URL when it is set, so a phone can reach it', () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://colorly-demo.example.dev');
    renderWithIntl(<HandOffCard />);

    expect(screen.getByTestId('match-qr')).toHaveAttribute('aria-label', expect.stringContaining('https://colorly-demo.example.dev/en/match'));
  });

  it('keeps a non-default mode in the QR code URL and omits ?mode= for the default scan mode', () => {
    const { unmount } = renderWithIntl(<HandOffCard mode="measure" />);
    expect(screen.getByTestId('match-qr')).toHaveAttribute(
      'aria-label',
      expect.stringContaining(`${window.location.origin}/en/match?mode=measure`),
    );
    unmount();

    renderWithIntl(<HandOffCard mode="scan" />);
    expect(screen.getByTestId('match-qr')).not.toHaveAttribute('aria-label', expect.stringContaining('?mode='));
  });
});
