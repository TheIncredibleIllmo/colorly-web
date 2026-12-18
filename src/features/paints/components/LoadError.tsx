'use client';

import { useTranslations } from 'next-intl';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';

/** A read that failed: what happened and a retry. The rows already on screen stay. */
export function LoadError({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations('common');
  return (
    <div className="flex flex-column align-items-start gap-2 my-3">
      <Message severity="error" text={t('loadError')} />
      <Button label={t('retry')} icon="pi pi-refresh" size="small" outlined onClick={onRetry} />
    </div>
  );
}
