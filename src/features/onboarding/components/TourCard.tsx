'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import type { CardComponentProps } from 'nextstepjs';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { shiftToFit } from '../lib/shiftToFit';

const EDGE_MARGIN_PX = 8;

/** One tour step, in the app's own Card and Button instead of the library's default look. */
export function TourCard({ step, currentStep, totalSteps, nextStep, prevStep, skipTour, arrow }: CardComponentProps) {
  const t = useTranslations();
  const last = currentStep === totalSteps - 1;
  const card = useRef<HTMLDivElement>(null);
  const applied = useRef(0);
  const [shift, setShift] = useState(0);

  // The library centers the card on the tab it points at, so on a narrow screen the first and last tabs push it past the
  // edge. The library's holder around the card is slid back inside the screen (with `translate`, which does not touch the
  // `transform` the library animates), and the arrow is slid the other way so it still points at the tab.
  useEffect(() => {
    const holder = card.current?.parentElement;
    const fit = () => {
      const rect = card.current?.getBoundingClientRect();
      if (!rect || !holder) return;
      const next = shiftToFit(rect.left - applied.current, rect.right - applied.current, window.innerWidth, EDGE_MARGIN_PX);
      if (next === applied.current) return;
      applied.current = next;
      holder.style.translate = `${next}px 0`;
      setShift(next);
    };
    fit();
    const timers = [150, 700].map((delay) => setTimeout(fit, delay)); // the library glides the card to the tab, then it is final
    window.addEventListener('resize', fit);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener('resize', fit);
    };
  }, [currentStep]);

  return (
    <Card ref={card} className="w-[min(18rem,calc(100vw-2rem))] shadow-lg" data-testid="tour-card" role="dialog" aria-label={t(step.title as 'onboarding.replayTour')}>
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
      <div className="pointer-events-none absolute inset-0" style={{ translate: `${-shift}px 0` }}>{arrow}</div>
    </Card>
  );
}
