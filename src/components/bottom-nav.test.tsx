import { screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ROUTES } from '@/config/routes';
import { renderWithIntl } from '@/test/render';
import { BottomNav } from './bottom-nav';
import { NAV_ITEMS } from './main-nav';

let pathname: string = ROUTES.explore;

vi.mock('next/font/google', () => ({
  Geist: () => ({ variable: '--font-sans' }),
}));
vi.mock('@/i18n/navigation', () => ({
  usePathname: () => pathname,
  Link: ({ href, children, ...props }: { href: string; children: ReactNode } & Record<string, unknown>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

describe('BottomNav', () => {
  beforeEach(() => {
    pathname = ROUTES.explore;
  });

  it('renders all five tabs and marks the active section, including nested routes', () => {
    pathname = ROUTES.explorePaints;
    renderWithIntl(<BottomNav />);

    const nav = screen.getByRole('navigation', { name: 'Main navigation' });
    expect(nav).toBeInTheDocument();

    for (const item of NAV_ITEMS) {
      const link = screen.getByTestId(`${item.testId}-tab`);
      expect(link).toHaveAttribute('href', item.href);
      if (item.href === ROUTES.explore) {
        expect(link).toHaveAttribute('aria-current', 'page');
      } else {
        expect(link).not.toHaveAttribute('aria-current');
      }
    }
  });

  it('hides itself on the login page', () => {
    pathname = ROUTES.login;
    const { container } = renderWithIntl(<BottomNav />);
    expect(container).toBeEmptyDOMElement();
  });

  it('keeps the Existences tab highlighted on /shopping-list without adding a sixth tab', () => {
    pathname = ROUTES.shoppingList;
    renderWithIntl(<BottomNav />);

    expect(screen.getAllByRole('link')).toHaveLength(5);
    expect(screen.getByTestId('nav-existences-tab')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('nav-explore-tab')).not.toHaveAttribute('aria-current');
  });

  it('keeps the Recipes tab highlighted on /recipes/mix, /projects and nested project routes without adding a sixth tab', () => {
    for (const route of [ROUTES.mix, ROUTES.projects, ROUTES.projectNew, ROUTES.project(42), ROUTES.projectEdit(42)]) {
      pathname = route;
      const { unmount } = renderWithIntl(<BottomNav />);

      expect(screen.getAllByRole('link')).toHaveLength(5);
      expect(screen.getByTestId('nav-recipes-tab')).toHaveAttribute('aria-current', 'page');
      expect(screen.getByTestId('nav-existences-tab')).not.toHaveAttribute('aria-current');
      unmount();
    }
  });

  it('keeps the Match tab highlighted on /match/wheel without adding a sixth tab', () => {
    pathname = ROUTES.colorWheel;
    renderWithIntl(<BottomNav />);

    expect(screen.getAllByRole('link')).toHaveLength(5);
    expect(screen.getByTestId('nav-match-tab')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('nav-explore-tab')).not.toHaveAttribute('aria-current');
  });

  it('stays fixed with safe-area padding around a fixed-height tab row', () => {
    renderWithIntl(<BottomNav />);

    const nav = screen.getByRole('navigation', { name: 'Main navigation' });
    expect(nav).toHaveClass(
      'fixed',
      'inset-x-0',
      'bottom-0',
      'transform-gpu',
      'pb-[env(safe-area-inset-bottom)]',
      'pl-[env(safe-area-inset-left)]',
      'pr-[env(safe-area-inset-right)]',
      'md:hidden',
    );

    const tabRow = nav.firstElementChild;
    expect(tabRow).toHaveClass('grid', 'grid-cols-5', 'h-(--bottom-nav-height)');

    // Safe-area padding lives on <nav>, never on the links, so the interactive row keeps a single constant height.
    for (const item of NAV_ITEMS) {
      const link = screen.getByTestId(`${item.testId}-tab`);
      expect(link).toHaveClass('h-full');
      expect(link).not.toHaveClass('pb-[env(safe-area-inset-bottom)]');
    }
  });

  it('exports viewportFit cover from the locale layout so iOS exposes safe-area insets', async () => {
    const { viewport } = await import('@/app/[locale]/layout');
    expect(viewport.viewportFit).toBe('cover');
  });
});
