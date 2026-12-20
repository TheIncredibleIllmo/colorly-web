'use client';

import { CameraOffIcon, RotateCcwIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

/** The camera did not open: say why and, when the person refused it, let them ask again without reloading the page. */
export function CameraBlocked({ status, onRetry }: { status: 'denied' | 'unavailable'; onRetry: () => void }) {
  const t = useTranslations('match');
  return (
    <Alert data-testid="camera-blocked">
      <CameraOffIcon aria-hidden />
      <AlertTitle>{status === 'denied' ? t('deniedTitle') : t('unavailableTitle')}</AlertTitle>
      <AlertDescription className="flex flex-col items-start gap-2">
        <span>{status === 'denied' ? t('deniedHelp') : t('unavailableHelp')}</span>
        <Button variant="outline" size="sm" onClick={onRetry} data-testid="camera-retry">
          <RotateCcwIcon data-icon="inline-start" />
          {t('tryAgain')}
        </Button>
      </AlertDescription>
    </Alert>
  );
}
