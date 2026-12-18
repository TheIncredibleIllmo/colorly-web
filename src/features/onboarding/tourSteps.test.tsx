import { describe, expect, it } from 'vitest';
import { buildTour } from './tourSteps';

describe('buildTour', () => {
  it('has the five destinations in the order of the nav', () => {
    const [tour] = buildTour(false);
    expect(tour.steps.map((step) => step.title)).toEqual([
      'onboarding.explore.title', 'onboarding.match.title', 'onboarding.recipes.title', 'onboarding.existences.title', 'onboarding.favorites.title',
    ]);
  });

  it('points a desktop at the top bar and a phone at the bottom tabs', () => {
    expect(buildTour(false)[0].steps.map((step) => step.selector)).toEqual(['#explore-nav', '#match-nav', '#recipes-nav', '#existences-nav', '#favorites-nav']);
    expect(buildTour(true)[0].steps.map((step) => step.selector)).toEqual(['#explore-nav-tab', '#match-nav-tab', '#recipes-nav-tab', '#existences-nav-tab', '#favorites-nav-tab']);
    expect(buildTour(true)[0].steps[0].side).toBe('top');
  });
});
