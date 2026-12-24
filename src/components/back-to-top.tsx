'use client';

import { ArrowUpIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { BACK_TO_TOP_VIEWPORTS } from '@/config/constants';

/** Floating button shown after scrolling down about two screens, sitting above the mobile tab bar. */
export function BackToTop() {
  const t = useTranslations('common');
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const update = () => {
      const threshold = window.innerHeight * BACK_TO_TOP_VIEWPORTS;
      setVisible(threshold > 0 && window.scrollY > threshold);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  if (!visible) return null;

  const scrollToTop = () => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      className="fixed right-[calc(env(safe-area-inset-right)+1rem)] bottom-[calc(var(--bottom-nav-height)+env(safe-area-inset-bottom)+1rem)] z-20 rounded-full border shadow-md md:right-[calc(env(safe-area-inset-right)+1.5rem)] md:bottom-[calc(env(safe-area-inset-bottom)+1.5rem)]"
      onClick={scrollToTop}
      data-testid="back-to-top"
    >
      <ArrowUpIcon data-icon="inline-start" aria-hidden />
      {t('backToTop')}
    </Button>
  );
}
