'use client';

import { useSession } from 'next-auth/react';
import { NextStepProvider, NextStepReact, useNextStep } from 'nextstepjs';
import { type ReactNode, Suspense, useEffect, useMemo } from 'react';
import { useIsPhone } from '@/features/camera-match/hooks/useIsPhone';
import { usePathname } from '@/i18n/navigation';
import { ROUTES } from '@/config/routes';
import { TOUR_NAME, TOUR_START_DELAY_MS } from '../constants';
import { useOnboardingStore } from '../store/useOnboardingStore';
import { buildTour } from '../tourSteps';
import { TourCard } from './TourCard';

/** Starts the tour once for a signed-in person who has not seen it, away from the login page. */
function AutoStartTour() {
  const { startNextStep } = useNextStep();
  const signedIn = useSession().status === 'authenticated';
  const hasCompletedTour = useOnboardingStore((state) => state.hasCompletedTour);
  const onLogin = usePathname() === ROUTES.login;

  useEffect(() => {
    if (!signedIn || hasCompletedTour || onLogin) return;
    const timer = setTimeout(() => startNextStep(TOUR_NAME), TOUR_START_DELAY_MS);
    return () => clearTimeout(timer);
  }, [signedIn, hasCompletedTour, onLogin, startNextStep]);

  return null;
}

/** The tour engine around the whole app, so the account menu can replay it from any page. */
export function OnboardingProvider({ children }: { children: ReactNode }) {
  const markCompleted = useOnboardingStore((state) => state.markCompleted);
  const onPhone = useIsPhone() ?? false;
  const tours = useMemo(() => buildTour(onPhone), [onPhone]);

  return (
    <NextStepProvider>
      <NextStepReact steps={tours} cardComponent={TourCard} onComplete={markCompleted} onSkip={markCompleted}>
        {/* Reading the URL makes it dynamic, so it waits behind Suspense and the rest of the page stays static. */}
        <Suspense>
          <AutoStartTour />
        </Suspense>
        {children}
      </NextStepReact>
    </NextStepProvider>
  );
}
