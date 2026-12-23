import { BookOpenIcon, CameraIcon, CompassIcon, HeartIcon, PackageIcon, type LucideIcon } from 'lucide-react';
import { ROUTES } from '@/config/routes';

export type NavItem = { href: string; labelKey: 'explore' | 'match' | 'recipes' | 'existences' | 'favorites'; icon: LucideIcon; testId: string };

/** The five destinations, in the order of the top bar and the phone's bottom tab bar. See docs/mvp-mockup-spec.md. */
export const NAV_ITEMS: NavItem[] = [
  { href: ROUTES.explore, labelKey: 'explore', icon: CompassIcon, testId: 'nav-explore' },
  { href: ROUTES.match, labelKey: 'match', icon: CameraIcon, testId: 'nav-match' },
  { href: ROUTES.recipes, labelKey: 'recipes', icon: BookOpenIcon, testId: 'nav-recipes' },
  { href: ROUTES.existences, labelKey: 'existences', icon: PackageIcon, testId: 'nav-existences' },
  { href: ROUTES.favorites, labelKey: 'favorites', icon: HeartIcon, testId: 'nav-favorites' },
];

/** Whether a top-level nav destination owns the current route; Shopping list lives under Existences, Projects under Recipes. */
export function isNavItemActive(href: string, pathname: string): boolean {
  if (pathname === href || pathname.startsWith(`${href}/`)) return true;
  if (href === ROUTES.recipes) return pathname === ROUTES.projects || pathname.startsWith(`${ROUTES.projects}/`);
  if (href === ROUTES.existences) return pathname === ROUTES.shoppingList || pathname.startsWith(`${ROUTES.shoppingList}/`);
  return false;
}
