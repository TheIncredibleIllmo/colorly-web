'use client';

import { CircleAlertIcon, RotateCwIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

/** A read that failed: what happened and a retry. The rows already on screen stay. */
export function LoadError({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations('common');
  return (
    <div className="my-3 flex flex-col items-start gap-2">
      <Alert variant="destructive">
        <CircleAlertIcon />
        <AlertTitle>{t('loadError')}</AlertTitle>
      </Alert>
      <Button variant="outline" size="sm" onClick={onRetry}>
        <RotateCwIcon data-icon="inline-start" />
        {t('retry')}
      </Button>
    </div>
  );
}
