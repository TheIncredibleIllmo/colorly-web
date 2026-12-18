'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Tag } from 'primereact/tag';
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
        className="paint-row w-full flex align-items-center gap-3 px-2 py-3 border-none bg-transparent text-left"
        style={{ color: 'inherit', font: 'inherit' }}
        onClick={() => onOpen(paint.id)}
      >
        <Swatch hex={paint.hexCode} />
        <span className="flex flex-column flex-1 overflow-hidden">
          <span className="font-semibold white-space-nowrap overflow-hidden text-overflow-ellipsis">{name}</span>
          <span className="text-color-secondary text-sm">{paintSubtitle(paint)}</span>
        </span>
        {paint.finish && <Tag value={paint.finish} severity="info" />}
        {paint.isDiscontinued && <Tag value={t('discontinued')} severity="warning" />}
      </button>
    </li>
  );
}
