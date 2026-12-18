'use client';

import { RotateCwIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useNextStep } from 'nextstepjs';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { TOUR_NAME } from '../constants';
import { useOnboardingStore } from '../store/useOnboardingStore';

/** "Replay tour" in the account menu: starts the tour again whatever was stored. */
export function ReplayTourMenuItem() {
  const { startNextStep } = useNextStep();
  const reset = useOnboardingStore((state) => state.reset);
  const t = useTranslations('onboarding');
  return (
    <DropdownMenuItem onClick={() => { reset(); startNextStep(TOUR_NAME); }} data-testid="replay-tour">
      <RotateCwIcon className="size-4" aria-hidden />
      {t('replayTour')}
    </DropdownMenuItem>
  );
}
