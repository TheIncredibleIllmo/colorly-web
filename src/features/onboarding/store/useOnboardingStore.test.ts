import { beforeEach, describe, expect, it } from 'vitest';
import { ONBOARDING_STORAGE_KEY } from '../constants';
import { useOnboardingStore } from './useOnboardingStore';

describe('useOnboardingStore', () => {
  beforeEach(() => {
    localStorage.clear();
    useOnboardingStore.setState({ hasCompletedTour: false });
  });

  it('starts with the tour not seen', () => expect(useOnboardingStore.getState().hasCompletedTour).toBe(false));

  it('remembers a finished or skipped tour in localStorage, and forgets it on reset', () => {
    useOnboardingStore.getState().markCompleted();
    expect(useOnboardingStore.getState().hasCompletedTour).toBe(true);
    expect(localStorage.getItem(ONBOARDING_STORAGE_KEY)).toContain('"hasCompletedTour":true');

    useOnboardingStore.getState().reset();
    expect(useOnboardingStore.getState().hasCompletedTour).toBe(false);
  });
});
