import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '@/test/render';
import { MatchView } from './MatchView';

const phone = vi.hoisted(() => ({ value: true as boolean | undefined }));

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => <a href={href} {...props}>{children}</a>,
}));
vi.mock('../hooks/useIsPhone', () => ({ useIsPhone: () => phone.value }));
vi.mock('./CameraCapture', () => ({ CameraCapture: () => <div data-testid="measure-screen" /> }));
vi.mock('./HandOffCard', () => ({ HandOffCard: () => <div data-testid="handoff" /> }));
vi.mock('@/features/scanner/components/ScanPot', () => ({
  ScanPot: ({ source }: { source: string }) => <div data-testid={`scan-${source}`} />,
}));
vi.mock('sonner', () => ({ toast: { dismiss: vi.fn(), error: vi.fn(), success: vi.fn() } }));

describe('MatchView', () => {
  it('gives a desktop the hand-off with the Match switch, and nothing while the device is not known yet', () => {
    phone.value = false;
    const { unmount } = renderWithIntl(<MatchView />);
    expect(screen.getByTestId('match-switch')).toBeInTheDocument();
    expect(screen.getByTestId('switch-match')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('switch-color-wheel')).toHaveAttribute('href', '/match/wheel');
    expect(screen.getByTestId('handoff')).toBeInTheDocument();
    unmount();

    phone.value = undefined;
    renderWithIntl(<MatchView />);
    expect(screen.queryByTestId('match-view')).not.toBeInTheDocument();
  });

  it('has three switches, each with a line saying what it does, and shows the matching screen', async () => {
    phone.value = true;
    renderWithIntl(<MatchView />);
    expect(screen.getByTestId('match-switch')).toBeInTheDocument();
    expect(screen.getByTestId('switch-match')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('measure-screen')).toBeInTheDocument();
    expect(screen.getByTestId('mode-hint')).toHaveTextContent('Point the camera');

    await userEvent.click(screen.getByTestId('mode-scan'));
    expect(screen.getByTestId('scan-code')).toBeInTheDocument();
    expect(screen.getByTestId('mode-hint')).toHaveTextContent('barcode');

    await userEvent.click(screen.getByTestId('mode-read'));
    expect(screen.getByTestId('scan-photo')).toBeInTheDocument();
    expect(screen.getByTestId('mode-hint')).toHaveTextContent('70.597');
  });

  it('dismisses the toasts of a mode when the mode changes', async () => {
    const { toast } = await import('sonner');
    phone.value = true;
    renderWithIntl(<MatchView />);

    await userEvent.click(screen.getByTestId('mode-scan'));
    expect(toast.dismiss).toHaveBeenCalled();
  });
});
