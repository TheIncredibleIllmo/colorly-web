import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { renderWithIntl } from '@/test/render';
import { THEME_COLORS, THEME_STORAGE_KEY } from '@/config/constants';
import { themeBootScript } from './theme';
import { ThemeToggle } from './theme-toggle';

describe('ThemeToggle', () => {
  afterEach(() => {
    document.documentElement.classList.remove('dark');
    localStorage.clear();
  });

  const themeColorTag = () => {
    const tag = document.head.appendChild(document.createElement('meta'));
    tag.name = 'theme-color';
    tag.content = THEME_COLORS.light;
    return tag;
  };

  it("keeps the browser's own bars in the theme's color", async () => {
    const tag = themeColorTag();
    renderWithIntl(<ThemeToggle />);

    await userEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
    expect(tag.content).toBe(THEME_COLORS.dark);

    await userEvent.click(await screen.findByRole('button', { name: 'Switch to light theme' }));
    expect(tag.content).toBe(THEME_COLORS.light);
    tag.remove();
  });

  it('restores the dark bars before the next visit paints', () => {
    const tag = themeColorTag();
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');

    new Function(themeBootScript)();
    document.dispatchEvent(new Event('DOMContentLoaded'));

    expect(document.documentElement).toHaveClass('dark');
    expect(tag.content).toBe(THEME_COLORS.dark);
    tag.remove();
  });

  it('switches to dark and back, and keeps the choice on this device', async () => {
    renderWithIntl(<ThemeToggle />);

    await userEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
    expect(document.documentElement).toHaveClass('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    await userEvent.click(await screen.findByRole('button', { name: 'Switch to light theme' }));
    expect(document.documentElement).not.toHaveClass('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });
});
