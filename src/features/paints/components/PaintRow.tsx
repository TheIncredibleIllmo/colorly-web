'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { paintName, paintSubtitle } from '../lib/display';
import type { PaintRowData } from '../types';
import { Swatch } from './Swatch';

/**
 * The row Explore, Favorites and Existences share: swatch, name, "brand · category · code", finish and Discontinued
 * tags. `actions` is the slot at the right (under the row on a phone, so nothing gets squeezed): the favorite and Existences toggles, or the pot count.
 */
export function PaintRow({ paint, onOpen, actions }: { paint: PaintRowData; onOpen: (paintId: number) => void; actions?: ReactNode }) {
  const t = useTranslations('paints');
  const locale = useLocale();
  const name = paintName(paint, locale);

  return (
    <li className="flex flex-wrap items-center border-b sm:flex-nowrap" data-testid="paint-row" data-paint-id={paint.id}>
      <button
        type="button"
        className="flex min-w-0 basis-full items-center gap-3 px-2 py-3 sm:basis-0 sm:flex-1 text-left outline-none hover:bg-muted/50 focus-visible:bg-muted/50"
        onClick={() => onOpen(paint.id)}
      >
        <Swatch hex={paint.hexCode} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="line-clamp-2 font-medium">{name}</span>
          <span className="text-sm text-muted-foreground">{paintSubtitle(paint)}</span>
        </span>
        {paint.finish && <Badge variant="info">{paint.finish}</Badge>}
        {paint.isDiscontinued && <Badge variant="warning">{t('discontinued')}</Badge>}
      </button>
      {actions && <div className="flex w-full shrink-0 items-center justify-end gap-1 px-1 pb-2 sm:w-auto sm:px-0 sm:pb-0 sm:pr-1">{actions}</div>}
    </li>
  );
}
