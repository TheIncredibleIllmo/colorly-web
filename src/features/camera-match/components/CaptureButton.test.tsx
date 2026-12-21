import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CaptureButton } from './CaptureButton';

const props = { label: 'Capture', busyLabel: 'Reading…', busy: false, disabled: false, testId: 'capture' };

describe('CaptureButton', () => {
  it('shows its label and calls back when pressed', async () => {
    const onClick = vi.fn();
    render(<CaptureButton {...props} onClick={onClick} />);

    await userEvent.click(screen.getByTestId('capture'));
    expect(screen.getByTestId('capture')).toHaveTextContent('Capture');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('shows the busy label and cannot be pressed while busy', async () => {
    const onClick = vi.fn();
    render(<CaptureButton {...props} busy onClick={onClick} />);

    expect(screen.getByTestId('capture')).toHaveTextContent('Reading…');
    expect(screen.getByTestId('capture')).toBeDisabled();
    await userEvent.click(screen.getByTestId('capture'));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('is disabled when the camera is not ready', () => {
    render(<CaptureButton {...props} disabled onClick={vi.fn()} />);

    expect(screen.getByTestId('capture')).toBeDisabled();
  });
});
