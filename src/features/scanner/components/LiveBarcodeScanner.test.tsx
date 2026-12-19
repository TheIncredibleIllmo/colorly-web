import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '@/test/render';
import { LiveBarcodeScanner } from './LiveBarcodeScanner';

const camera = vi.hoisted(() => ({ status: 'ready' as 'pending' | 'ready' | 'denied' | 'unavailable' }));
const scan = vi.hoisted(() => ({ status: 'scanning' as 'loading' | 'scanning' | 'failed', onCode: undefined as undefined | ((code: string) => void), enabled: false }));

vi.mock('@/features/camera-match/hooks/useCamera', () => ({ useCamera: () => ({ videoRef: { current: null }, status: camera.status }) }));
vi.mock('../hooks/useBarcodeScan', () => ({
  useBarcodeScan: (_ref: unknown, enabled: boolean, onCode: (code: string) => void) => {
    scan.enabled = enabled;
    scan.onCode = onCode;
    return scan.status;
  },
}));

describe('LiveBarcodeScanner', () => {
  it('tells where to put the barcode, and reads only once the camera is open', () => {
    camera.status = 'ready';
    scan.status = 'scanning';
    renderWithIntl(<LiveBarcodeScanner onCode={vi.fn()} onClose={vi.fn()} />);

    expect(screen.getByTestId('barcode-hint')).toHaveTextContent('Put the barcode on the line');
    expect(scan.enabled).toBe(true);
  });

  it('does not read while the browser still asks for the camera', () => {
    camera.status = 'pending';
    renderWithIntl(<LiveBarcodeScanner onCode={vi.fn()} onClose={vi.fn()} />);

    expect(scan.enabled).toBe(false);
  });

  it('hands over the code it reads', () => {
    camera.status = 'ready';
    const onCode = vi.fn();
    renderWithIntl(<LiveBarcodeScanner onCode={onCode} onClose={vi.fn()} />);

    scan.onCode?.('8429551709514');

    expect(onCode).toHaveBeenCalledWith('8429551709514');
  });

  it('explains a blocked camera and shows no video', () => {
    camera.status = 'denied';
    renderWithIntl(<LiveBarcodeScanner onCode={vi.fn()} onClose={vi.fn()} />);

    expect(screen.getByTestId('camera-blocked')).toHaveTextContent('The camera is blocked');
    expect(screen.queryByTestId('barcode-video')).not.toBeInTheDocument();
  });

  it('says when the reader could not start', () => {
    camera.status = 'ready';
    scan.status = 'failed';
    renderWithIntl(<LiveBarcodeScanner onCode={vi.fn()} onClose={vi.fn()} />);

    expect(screen.getByTestId('barcode-hint')).toHaveTextContent('could not start');
  });

  it('closes the camera on request', async () => {
    camera.status = 'ready';
    scan.status = 'scanning';
    const onClose = vi.fn();
    renderWithIntl(<LiveBarcodeScanner onCode={vi.fn()} onClose={onClose} />);

    await userEvent.click(screen.getByTestId('close-scanner'));

    expect(onClose).toHaveBeenCalledOnce();
  });
});
