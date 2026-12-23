import { act, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PwaSplash } from './pwa-splash';

describe('PwaSplash', () => {
  afterEach(() => {
    delete document.documentElement.dataset.pwaSplash;
    vi.useRealTimers();
  });

  it('stays inert when not in a standalone cold launch', () => {
    render(<PwaSplash />);
    expect(document.getElementById('pwa-splash')).toBeInTheDocument();
    expect(document.documentElement.dataset.pwaSplash).toBeUndefined();
  });

  it('fades out and clears the html attribute after a standalone cold launch', () => {
    vi.useFakeTimers();
    document.documentElement.dataset.pwaSplash = '1';
    render(<PwaSplash />);

    const splash = document.getElementById('pwa-splash');
    expect(splash).toHaveClass('opacity-100');

    act(() => vi.advanceTimersByTime(450));
    expect(splash).toHaveClass('opacity-0');

    act(() => vi.advanceTimersByTime(300));
    expect(document.documentElement.dataset.pwaSplash).toBeUndefined();
  });
});
