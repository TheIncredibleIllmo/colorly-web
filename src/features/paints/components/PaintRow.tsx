'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { paintName, paintSubtitle } from '../lib/display';
import type { PaintRowData } from '../types';
import { Swatch } from './Swatch';

/**
 * The row Explore, Favorites and Existences share. The paint's details are on the left: swatch, name, "brand ·
 * category · code" and, under them, the finish and Discontinued tags plus `meta` (the pot count in Existences). The
 * actions are on the right (`actions`: the favorite and Existences toggles). Long names and subtitles are cut at two
 * lines with an ellipsis, so a row never grows past its place on a phone.
 */
export function PaintRow({ paint, onOpen, meta, actions }: { paint: PaintRowData; onOpen: (paintId: number) => void; meta?: ReactNode; actions?: ReactNode }) {
  const t = useTranslations('paints');
  const locale = useLocale();
  const name = paintName(paint, locale);
  const hasTags = Boolean(paint.finish) || paint.isDiscontinued || meta !== undefined;

  return (
    <li className="flex items-center border-b py-2" data-testid="paint-row" data-paint-id={paint.id}>
      <button
        type="button"
        className="flex min-w-0 flex-1 items-center gap-3 rounded-xl pr-2 text-left outline-none hover:bg-muted/50 focus-visible:bg-muted/50"
        onClick={() => onOpen(paint.id)}
      >
        <Swatch hex={paint.hexCode} size="row" />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5 py-1">
          <span className="line-clamp-2 break-words font-medium">{name}</span>
          <span className="line-clamp-2 break-words text-sm text-muted-foreground">{paintSubtitle(paint)}</span>
          {hasTags && (
            <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
              {paint.finish && <Badge variant="info">{paint.finish}</Badge>}
              {paint.isDiscontinued && <Badge variant="warning">{t('discontinued')}</Badge>}
              {meta}
            </span>
          )}
        </span>
      </button>
      {actions && <div className="flex shrink-0 items-center gap-1 pr-1">{actions}</div>}
    </li>
  );
}
