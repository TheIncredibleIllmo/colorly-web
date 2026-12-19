import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FilePicker } from './file-picker';

const picker = (props: Partial<Parameters<typeof FilePicker>[0]> = {}) =>
  render(<FilePicker label="Choose logo" accept="image/png" onFile={vi.fn()} inputTestId="file" buttonTestId="button" {...props} />);

describe('FilePicker', () => {
  it('hands over the file chosen with the hidden input', async () => {
    const onFile = vi.fn();
    picker({ onFile });
    const file = new File(['x'], 'logo.png', { type: 'image/png' });

    await userEvent.upload(screen.getByTestId('file'), file);

    expect(onFile).toHaveBeenCalledWith(file);
  });

  it('opens the system picker from its button', async () => {
    picker();
    const click = vi.spyOn(screen.getByTestId('file'), 'click');

    await userEvent.click(screen.getByRole('button', { name: 'Choose logo' }));

    expect(click).toHaveBeenCalled();
  });

  it('is off while a file is being sent', () => {
    picker({ pending: true });

    expect(screen.getByRole('button', { name: 'Choose logo' })).toBeDisabled();
  });

  it('lets the same file be chosen twice', async () => {
    const onFile = vi.fn();
    picker({ onFile });
    const file = new File(['x'], 'logo.png', { type: 'image/png' });

    await userEvent.upload(screen.getByTestId('file'), file);
    await userEvent.upload(screen.getByTestId('file'), file);

    expect(onFile).toHaveBeenCalledTimes(2);
  });
});
