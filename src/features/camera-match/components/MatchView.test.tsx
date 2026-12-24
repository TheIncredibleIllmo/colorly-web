import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '@/test/render';
import { MatchView } from './MatchView';

const phone = vi.hoisted(() => ({ value: true as boolean | undefined }));
const searchParams = vi.hoisted(() => ({ current: new URLSearchParams() }));

vi.mock('next/navigation', () => ({ useSearchParams: () => searchParams.current }));
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => <a href={href} {...props}>{children}</a>,
}));
vi.mock('../hooks/useIsPhone', () => ({ useIsPhone: () => phone.value }));
vi.mock('./CameraCapture', () => ({ CameraCapture: () => <div data-testid="measure-screen" /> }));
vi.mock('./HandOffCard', () => ({ HandOffCard: ({ mode }: { mode?: string }) => <div data-testid="handoff" data-mode={mode} /> }));
vi.mock('@/features/scanner/components/ScanPot', () => ({
  ScanPot: ({ source }: { source: string }) => <div data-testid={`scan-${source}`} />,
}));
vi.mock('sonner', () => ({ toast: { dismiss: vi.fn(), error: vi.fn(), success: vi.fn() } }));

describe('MatchView', () => {
  beforeEach(() => {
    phone.value = true;
    searchParams.current = new URLSearchParams();
  });

  it('gives a desktop the hand-off with the Match switch, and nothing while the device is not known yet', () => {
    phone.value = false;
    const { unmount } = renderWithIntl(<MatchView />);
    expect(screen.getByTestId('match-switch')).toBeInTheDocument();
    expect(screen.getByTestId('switch-match')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('switch-color-wheel')).toHaveAttribute('href', '/match/wheel');
    expect(screen.getByTestId('handoff')).toHaveAttribute('data-mode', 'scan');
    unmount();

    phone.value = undefined;
    renderWithIntl(<MatchView />);
    expect(screen.queryByTestId('match-view')).not.toBeInTheDocument();
  });

  it('passes a requested ?mode= to the desktop hand-off and falls back to scan for unknown values', () => {
    phone.value = false;
    searchParams.current = new URLSearchParams('mode=measure');
    const { unmount } = renderWithIntl(<MatchView />);
    expect(screen.getByTestId('handoff')).toHaveAttribute('data-mode', 'measure');
    unmount();

    searchParams.current = new URLSearchParams('mode=unknown');
    renderWithIntl(<MatchView />);
    expect(screen.getByTestId('handoff')).toHaveAttribute('data-mode', 'scan');
  });

  it('orders tabs as Scan pot, Read brand code, Measure color, with Scan pot selected by default', async () => {
    renderWithIntl(<MatchView />);
    expect(screen.getByTestId('match-switch')).toBeInTheDocument();
    expect(screen.getByTestId('switch-match')).toHaveAttribute('aria-current', 'page');

    const group = screen.getByRole('group', { name: 'Match mode' });
    const tabs = within(group).getAllByRole('button');
    expect(tabs.map((tab) => tab.getAttribute('data-testid'))).toEqual(['mode-scan', 'mode-read', 'mode-measure']);
    for (const tab of tabs) {
      expect(tab).toHaveClass('min-h-10');
    }

    expect(screen.getByTestId('mode-scan')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('scan-code')).toBeInTheDocument();
    expect(screen.queryByTestId('measure-screen')).not.toBeInTheDocument();
    expect(screen.getByTestId('mode-hint')).toHaveTextContent('barcode');

    await userEvent.click(screen.getByTestId('mode-read'));
    expect(screen.getByTestId('scan-photo')).toBeInTheDocument();
    expect(screen.getByTestId('mode-hint')).toHaveTextContent('70.597');

    await userEvent.click(screen.getByTestId('mode-measure'));
    expect(screen.getByTestId('measure-screen')).toBeInTheDocument();
    expect(screen.getByTestId('mode-hint')).toHaveTextContent('Point the camera');
  });

  it('honors ?mode=measure and ?mode=read, and falls back to Scan pot for unknown values', () => {
    searchParams.current = new URLSearchParams('mode=measure');
    const first = renderWithIntl(<MatchView />);
    expect(screen.getByTestId('mode-measure')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('measure-screen')).toBeInTheDocument();
    first.unmount();

    searchParams.current = new URLSearchParams('mode=read');
    const second = renderWithIntl(<MatchView />);
    expect(screen.getByTestId('mode-read')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('scan-photo')).toBeInTheDocument();
    second.unmount();

    searchParams.current = new URLSearchParams('mode=unexpected');
    renderWithIntl(<MatchView />);
    expect(screen.getByTestId('mode-scan')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('scan-code')).toBeInTheDocument();
  });

  it('dismisses the toasts of a mode when the mode changes', async () => {
    const { toast } = await import('sonner');
    renderWithIntl(<MatchView />);

    await userEvent.click(screen.getByTestId('mode-measure'));
    expect(toast.dismiss).toHaveBeenCalled();
  });
});
