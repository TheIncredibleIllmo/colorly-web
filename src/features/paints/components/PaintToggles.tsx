'use client';

import { HeartIcon, PackageCheckIcon, PackageIcon } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { Toggle } from '@/components/ui/toggle';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { usePaintToggles } from '../api/usePaintToggles';

/** Each action has its own color on every list: the heart is pink, the box blue (the delete action is red). */
const FAVORITE_ICON = 'text-pink-600 dark:text-pink-400';
const EXISTENCE_ICON = 'text-blue-600 dark:text-blue-400';

/** The heart and the box. Not shown to a visitor who is not signed in: nothing asks them to sign in until they open a personal screen. */
export function PaintToggles({ paintId, isFavorite, inExistences, onToggled }: {
  paintId: number;
  isFavorite: boolean;
  inExistences: boolean;
  /** Told after a press, for a parent that keeps its own copy of the marks. */
  onToggled?: (mark: 'isFavorite' | 'inExistences', value: boolean) => void;
}) {
  const t = useTranslations('paints');
  const { status } = useSession();
  const { favorite, existence } = usePaintToggles();
  if (status !== 'authenticated') return null;

  const favoriteLabel = isFavorite ? t('removeFavorite') : t('addFavorite');
  const existenceLabel = inExistences ? t('removeExistence') : t('addExistence');

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger
          render={
            <Toggle
              aria-label={favoriteLabel}
              pressed={isFavorite}
              onPressedChange={(value) => { onToggled?.('isFavorite', value); favorite.mutate({ paintId, value }); }}
              data-testid="favorite-toggle"
            />
          }
        >
          <HeartIcon className={`${FAVORITE_ICON} ${isFavorite ? 'fill-current' : ''}`} aria-hidden />
        </TooltipTrigger>
        <TooltipContent>{favoriteLabel}</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger
          render={
            <Toggle
              aria-label={existenceLabel}
              pressed={inExistences}
              onPressedChange={(value) => { onToggled?.('inExistences', value); existence.mutate({ paintId, value }); }}
              data-testid="existence-toggle"
            />
          }
        >
          {inExistences ? <PackageCheckIcon className={EXISTENCE_ICON} aria-hidden /> : <PackageIcon className={EXISTENCE_ICON} aria-hidden />}
        </TooltipTrigger>
        <TooltipContent>{existenceLabel}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
