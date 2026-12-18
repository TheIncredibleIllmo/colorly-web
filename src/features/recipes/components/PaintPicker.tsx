'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { useSearchPaints } from '@/features/paints/api/useSearchPaints';
import { MAX_SEARCH_LENGTH, SEARCH_DELAY_MS } from '@/features/paints/constants';
import { useDebouncedValue } from '@/features/paints/hooks/useDebouncedValue';
import { Swatch } from '@/features/paints/components/Swatch';
import { paintName, paintSubtitle } from '@/features/paints/lib/display';
import { NO_FILTERS } from '@/features/paints/lib/paintFilters';
import type { PaintListItem } from '@/features/paints/types';
import { PICKER_RESULT_COUNT } from '../constants';

/** Search the catalog and pick one paint for an ingredient. Results appear once something is typed. */
export function PaintPicker({ onPick }: { onPick: (paint: PaintListItem) => void }) {
  const t = useTranslations('recipes');
  const locale = useLocale();
  const [text, setText] = useState('');
  const q = useDebouncedValue(text.trim() || undefined, SEARCH_DELAY_MS);
  const results = useSearchPaints({ ...NO_FILTERS, q });
  const paints = q ? (results.data?.pages[0]?.items ?? []).slice(0, PICKER_RESULT_COUNT) : [];

  return (
    <div className="flex flex-col gap-2" data-testid="paint-picker">
      <Input type="search" aria-label={t('findPaint')} placeholder={t('findPaint')} maxLength={MAX_SEARCH_LENGTH} value={text} onChange={(event) => setText(event.target.value)} data-testid="picker-search" />
      {q && results.isSuccess && paints.length === 0 && <p className="text-sm text-muted-foreground">{t('noPaints')}</p>}
      {paints.length > 0 && (
        <ul className="max-h-56 overflow-auto rounded-lg border">
          {paints.map((paint) => (
            <li key={paint.id}>
              <button type="button" className="flex w-full items-center gap-2 px-2 py-2 text-left hover:bg-muted/50" onClick={() => { onPick(paint); setText(''); }} data-testid="picker-option">
                <Swatch hex={paint.hexCode} size="1.25rem" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-medium">{paintName(paint, locale)}</span>
                  <span className="text-xs text-muted-foreground">{paintSubtitle(paint)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
