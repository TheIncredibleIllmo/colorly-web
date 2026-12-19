'use client';

import { useTranslations } from 'next-intl';
import type { CardComponentProps } from 'nextstepjs';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

/** One tour step, in the app's own Card and Button instead of the library's default look. */
export function TourCard({ step, currentStep, totalSteps, nextStep, prevStep, skipTour, arrow }: CardComponentProps) {
  const t = useTranslations();
  const last = currentStep === totalSteps - 1;
  return (
    <Card className="w-[min(18rem,calc(100vw-2rem))] shadow-lg" data-testid="tour-card" role="dialog" aria-label={t(step.title as 'onboarding.replayTour')}>
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <span className="text-primary [&_svg]:size-5">{step.icon}</span>
          <h2 className="font-heading text-base font-semibold">{t(step.title as 'onboarding.replayTour')}</h2>
        </div>
        <p className="text-sm text-muted-foreground">{typeof step.content === 'string' ? t(step.content as 'onboarding.replayTour') : step.content}</p>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex gap-1" aria-label={t('onboarding.progress', { current: currentStep + 1, total: totalSteps })} role="img">
            {Array.from({ length: totalSteps }, (_, index) => (
              <span key={index} className={`size-1.5 rounded-full ${index === currentStep ? 'bg-primary' : 'bg-muted'}`} />
            ))}
          </span>
          <span className="flex flex-wrap gap-1">
            {!last && skipTour && <Button variant="ghost" size="sm" onClick={skipTour} data-testid="tour-skip">{t('onboarding.skip')}</Button>}
            {currentStep > 0 && <Button variant="outline" size="sm" onClick={prevStep}>{t('onboarding.back')}</Button>}
            <Button size="sm" onClick={nextStep} data-testid="tour-next">{last ? t('onboarding.done') : t('onboarding.next')}</Button>
          </span>
        </div>
      </CardContent>
      {arrow}
    </Card>
  );
}
