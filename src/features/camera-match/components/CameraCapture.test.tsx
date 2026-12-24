import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '@/test/render';
import { toast } from 'sonner';
import { CameraCapture } from './CameraCapture';

const mutate = vi.fn();
const answer = vi.hoisted(() => ({ data: undefined as unknown }));
const frames = vi.hoisted(() => ({ reference: [0, 0, 0, 255] as number[], color: { r: 200, g: 180, b: 130 } }));

// jsdom plays no video: the screen only needs to see one with a picture.
Object.defineProperty(HTMLVideoElement.prototype, 'videoWidth', { get: () => 640 });
const videoRef = vi.hoisted(() => ({ current: null as HTMLVideoElement | null }));
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => <a href={href} {...props}>{children}</a>,
}));
vi.mock('../hooks/useCamera', () => ({ useCamera: () => ({ videoRef, status: 'ready' }) }));
vi.mock('../api/useMatchColor', () => ({ useMatchColor: () => ({ mutate, isPending: false, isError: false, data: answer.data }) }));
vi.mock('./MatchResults', () => ({ MatchResults: () => null }));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn(), dismiss: vi.fn() } }));
vi.mock('../lib/extractColor', async (original) => ({
  ...(await original<typeof import('../lib/extractColor')>()),
  captureColor: async () => frames.color,
  guideBoxFrames: async () => [Uint8ClampedArray.from(frames.reference)],
}));

const whiteCard = (r: number, g: number, b: number) => Array.from({ length: 50 }, () => [r, g, b, 255]).flat();

describe('CameraCapture calibration', () => {
  beforeEach(() => mutate.mockReset());
  afterEach(() => vi.useRealTimers());

  it('suggests calibrating and shows no tag until it is done', () => {
    renderWithIntl(<CameraCapture />);

    expect(screen.getByTestId('calibration-tip')).toBeInTheDocument();
    expect(screen.queryByTestId('calibrated-tag')).not.toBeInTheDocument();
  });

  it('asks for white paper, then shows the Calibrated tag once the card reads as white', async () => {
    frames.reference = whiteCard(236, 240, 238);
    renderWithIntl(<CameraCapture />);

    await userEvent.click(screen.getByTestId('calibrate-button'));
    expect(screen.getByTestId('camera-hint')).toHaveTextContent('white paper');
    await userEvent.click(screen.getByTestId('use-as-white'));

    expect(await screen.findByTestId('calibrated-tag')).toHaveTextContent('Calibrated');
    expect(screen.queryByTestId('calibration-tip')).not.toBeInTheDocument();
    expect(screen.getByTestId('calibrate-button')).toHaveTextContent('Recalibrate');
  });

  it.each([
    [255, 252, 250, 'Too bright'],
    [50, 48, 47, 'Too dark'],
    [240, 150, 90, 'does not look white'],
  ])('refuses a card that reads %i, %i, %i and says why', async (r, g, b, message) => {
    frames.reference = whiteCard(r, g, b);
    renderWithIntl(<CameraCapture />);

    await userEvent.click(screen.getByTestId('calibrate-button'));
    await userEvent.click(screen.getByTestId('use-as-white'));

    expect(await screen.findByTestId('calibration-problem')).toHaveTextContent(message);
    expect(screen.queryByTestId('calibrated-tag')).not.toBeInTheDocument();
  });

  it('matches the corrected color once calibrated, and the plain one before', async () => {
    renderWithIntl(<CameraCapture />);
    await userEvent.click(screen.getByTestId('capture-button'));
    expect(mutate.mock.lastCall![0]).toEqual({ r: 200, g: 180, b: 130 });
    expect(screen.getByTestId('measured-open-wheel')).toHaveAttribute('href', '/match/wheel?hex=C8B482');

    frames.reference = whiteCard(250, 230, 190); // a warm light
    await userEvent.click(screen.getByTestId('calibrate-button'));
    await userEvent.click(screen.getByTestId('use-as-white'));
    await screen.findByTestId('calibrated-tag');
    await userEvent.click(screen.getByTestId('capture-button'));

    const corrected = mutate.mock.lastCall![0] as { r: number; g: number; b: number };
    expect(corrected).not.toEqual({ r: 200, g: 180, b: 130 });
    expect(corrected.b / corrected.r).toBeGreaterThan(130 / 200); // the warm cast is gone
  });

  it('does not say how many matches came back when the screen opens with an answer it already has', async () => {
    answer.data = [{ paintId: 1 }, { paintId: 2 }];
    renderWithIntl(<CameraCapture />);
    await act(async () => {});
    expect(toast.success).not.toHaveBeenCalled(); // the router keeps this screen alive: coming back is not a new answer
    answer.data = undefined;
  });

  it('says how many matches came back when the answer arrives, once, and not again on a new visit to the screen', async () => {
    const view = renderWithIntl(<CameraCapture />);
    await userEvent.click(screen.getByTestId('capture-button'));
    expect(toast.success).not.toHaveBeenCalled(); // nothing has come back yet

    const { onSuccess } = mutate.mock.lastCall![1] as { onSuccess: (matches: unknown[]) => void };
    act(() => onSuccess([{ paintId: 1 }, { paintId: 2 }]));
    expect(toast.success).toHaveBeenCalledTimes(1);

    view.unmount();
    renderWithIntl(<CameraCapture />); // coming back to Match: the old answer is not announced again
    await act(async () => {});
    expect(toast.success).toHaveBeenCalledTimes(1);
  });

  it('lapses after 10 minutes', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    frames.reference = whiteCard(236, 240, 238);
    renderWithIntl(<CameraCapture />);
    await userEvent.click(screen.getByTestId('calibrate-button'));
    await userEvent.click(screen.getByTestId('use-as-white'));
    await screen.findByTestId('calibrated-tag');

    await act(() => vi.advanceTimersByTimeAsync(10 * 60 * 1000 + 1));

    expect(screen.queryByTestId('calibrated-tag')).not.toBeInTheDocument();
    expect(screen.getByTestId('calibration-tip')).toBeInTheDocument();
  });

  it('goes back to capturing when the Admin cancels', async () => {
    renderWithIntl(<CameraCapture />);

    await userEvent.click(screen.getByTestId('calibrate-button'));
    await userEvent.click(screen.getByTestId('cancel-calibration'));

    expect(screen.getByTestId('capture-button')).toBeInTheDocument();
  });
});
