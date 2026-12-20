import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '@/test/render';
import { LabelCamera } from './LabelCamera';

const camera = vi.hoisted(() => ({ status: 'ready' as 'pending' | 'ready' | 'denied' | 'unavailable', retry: vi.fn() }));
const crop = vi.hoisted(() => ({ capture: vi.fn() }));

vi.mock('@/features/camera-match/hooks/useCamera', () => ({ useCamera: () => ({ videoRef: { current: document.createElement('video') }, status: camera.status, retry: camera.retry }) }));
vi.mock('../lib/labelCrop', async (original) => ({ ...(await original<typeof import('../lib/labelCrop')>()), captureLabel: crop.capture }));

describe('LabelCamera', () => {
  beforeEach(() => { camera.status = 'ready'; camera.retry.mockReset(); crop.capture.mockReset(); });

  it('shows the guide box and sends the cropped picture when Read code is pressed', async () => {
    const photo = new File(['x'], 'label.jpg', { type: 'image/jpeg' });
    crop.capture.mockResolvedValue(photo);
    const onPhoto = vi.fn();
    renderWithIntl(<LabelCamera busy={false} onPhoto={onPhoto} onClose={vi.fn()} />);

    expect(screen.getByTestId('label-box')).toBeInTheDocument();
    expect(screen.getByTestId('label-hint')).toHaveTextContent('inside the box');
    await userEvent.click(screen.getByTestId('label-capture'));

    expect(onPhoto).toHaveBeenCalledWith(photo);
  });

  it('says so when the picture could not be taken, and sends nothing', async () => {
    crop.capture.mockRejectedValue(new Error('no picture'));
    const onPhoto = vi.fn();
    renderWithIntl(<LabelCamera busy={false} onPhoto={onPhoto} onClose={vi.fn()} />);

    await userEvent.click(screen.getByTestId('label-capture'));

    expect(await screen.findByText('The picture could not be taken. Try again.')).toBeInTheDocument();
    expect(onPhoto).not.toHaveBeenCalled();
  });

  it('cannot take another picture while the last one is being read', () => {
    renderWithIntl(<LabelCamera busy onPhoto={vi.fn()} onClose={vi.fn()} />);

    expect(screen.getByTestId('label-capture')).toBeDisabled();
  });

  it('lets the person ask for the camera again, and still choose a photo, when the camera is blocked', async () => {
    camera.status = 'denied';
    const onPhoto = vi.fn();
    renderWithIntl(<LabelCamera busy={false} onPhoto={onPhoto} onClose={vi.fn()} />);

    await userEvent.click(screen.getByTestId('camera-retry'));
    expect(camera.retry).toHaveBeenCalled();

    const file = new File(['x'], 'gallery.jpg', { type: 'image/jpeg' });
    await userEvent.upload(screen.getByTestId('photo-input'), file);
    expect(onPhoto).toHaveBeenCalledWith(file);
  });
});
