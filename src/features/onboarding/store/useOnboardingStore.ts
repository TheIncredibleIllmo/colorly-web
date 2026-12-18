import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ONBOARDING_STORAGE_KEY } from '../constants';

interface OnboardingState {
  hasCompletedTour: boolean;
  markCompleted: () => void;
  reset: () => void;
}

/** Whether this browser has seen the tour (skipping counts as seen). Device-scoped on purpose: docs/onboarding-strategy.md. */
export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      hasCompletedTour: false,
      markCompleted: () => set({ hasCompletedTour: true }),
      reset: () => set({ hasCompletedTour: false }),
    }),
    { name: ONBOARDING_STORAGE_KEY },
  ),
);
