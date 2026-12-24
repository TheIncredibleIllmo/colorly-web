import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '@/test/render';
import { BackToTop } from './back-to-top';

function setScroll(innerHeight: number, scrollY: number) {
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: innerHeight });
  Object.defineProperty(window, 'scrollY', { configurable: true, value: scrollY });
  fireEvent.scroll(window);
}

describe('BackToTop', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    setScroll(800, 0);
  });

  it('stays hidden until the visitor scrolls past two screens', () => {
    setScroll(800, 0);
    renderWithIntl(<BackToTop />);

    expect(screen.queryByTestId('back-to-top')).not.toBeInTheDocument();

    setScroll(800, 1600);
    expect(screen.queryByTestId('back-to-top')).not.toBeInTheDocument();

    setScroll(800, 1601);
    const button = screen.getByRole('button', { name: 'Back to top' });
    expect(button).toBeInTheDocument();
    expect(button).toHaveClass(
      'right-[calc(env(safe-area-inset-right)+1rem)]',
      'bottom-[calc(var(--bottom-nav-height)+env(safe-area-inset-bottom)+1rem)]',
      'md:right-[calc(env(safe-area-inset-right)+1.5rem)]',
      'md:bottom-[calc(env(safe-area-inset-bottom)+1.5rem)]',
    );
  });

  it('scrolls smoothly to the top when motion is allowed, and jumps directly when reduced motion is preferred', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    let reduced = false;
    vi.spyOn(window, 'matchMedia').mockImplementation(() => ({ matches: reduced }) as MediaQueryList);

    setScroll(600, 1500);
    renderWithIntl(<BackToTop />);

    await userEvent.click(screen.getByTestId('back-to-top'));
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: 'smooth' });

    reduced = true;
    await userEvent.click(screen.getByTestId('back-to-top'));
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: 'auto' });
  });
});
