import { BookOpenIcon, CameraIcon, CompassIcon, HeartIcon, PackageIcon } from 'lucide-react';
import type { Step } from 'nextstepjs';
import { navLinkId, navTabId, TOUR_NAME } from './constants';

type Key = 'explore' | 'match' | 'recipes' | 'existences' | 'favorites';

const STEPS: { key: Key; icon: ReactIcon }[] = [
  { key: 'explore', icon: CompassIcon },
  { key: 'match', icon: CameraIcon },
  { key: 'recipes', icon: BookOpenIcon },
  { key: 'existences', icon: PackageIcon },
  { key: 'favorites', icon: HeartIcon },
];
type ReactIcon = typeof CompassIcon;

/**
 * The tour: one card per destination, each with the icon of the nav item it points at. Title and content are message
 * keys, resolved by the TourCard. A phone points at the bottom tabs, a desktop at the top bar's links.
 */
export function buildTour(onPhone: boolean): { tour: string; steps: Omit<Step, 'showControls' | 'showSkip'>[] }[] {
  return [
    {
      tour: TOUR_NAME,
      steps: STEPS.map(({ key, icon: Icon }) => ({
        icon: <Icon aria-hidden />,
        title: `onboarding.${key}.title`,
        content: `onboarding.${key}.content`,
        selector: `#${onPhone ? navTabId(key) : navLinkId(key)}`,
        side: onPhone ? ('top' as const) : ('bottom' as const),
        selectorRetryAttempts: 5,
      })),
    },
  ];
}
