'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { paintName, paintSubtitle } from '../lib/display';
import type { PaintListItem } from '../types';
import { Swatch } from './Swatch';

/**
 * The row Explore shows, and Favorites and Existences will too: swatch, name, "brand · category · code", finish and
 * Discontinued tags. The favorite and Existences toggles come with sign-in.
 */
export function PaintRow({ paint, onOpen }: { paint: PaintListItem; onOpen: (paintId: number) => void }) {
  const t = useTranslations('paints');
  const locale = useLocale();
  const name = paintName(paint, locale);

  return (
    <li>
      <button
        type="button"
        className="flex w-full items-center gap-3 border-b px-2 py-3 text-left outline-none hover:bg-muted/50 focus-visible:bg-muted/50"
        onClick={() => onOpen(paint.id)}
      >
        <Swatch hex={paint.hexCode} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-medium">{name}</span>
          <span className="text-sm text-muted-foreground">{paintSubtitle(paint)}</span>
        </span>
        {paint.finish && <Badge variant="info">{paint.finish}</Badge>}
        {paint.isDiscontinued && <Badge variant="warning">{t('discontinued')}</Badge>}
      </button>
    </li>
  );
}
