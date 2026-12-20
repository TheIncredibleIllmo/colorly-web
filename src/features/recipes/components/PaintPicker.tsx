'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { usePaintCollection } from '@/features/paints/api/usePaintCollection';
import { useSearchPaints } from '@/features/paints/api/useSearchPaints';
import { MAX_SEARCH_LENGTH, SEARCH_DELAY_MS } from '@/features/paints/constants';
import { useDebouncedValue } from '@/features/paints/hooks/useDebouncedValue';
import { Swatch } from '@/features/paints/components/Swatch';
import { paintName, paintSubtitle } from '@/features/paints/lib/display';
import { NO_FILTERS } from '@/features/paints/lib/paintFilters';
import type { PaintRowData } from '@/features/paints/types';
import { PICKER_RESULT_COUNT } from '../constants';

/** Where the picker looks: every paint, or only what you own or love. */
export type PickerScope = 'all' | 'existences' | 'favorites';
const SCOPES: PickerScope[] = ['all', 'existences', 'favorites'];

/**
 * Pick one paint for an ingredient, from the whole catalog, from your Existences or from your Favorites. In the whole
 * catalog the results appear once something is typed; in your own lists they show at once (they are short), and typing
 * narrows them.
 */
export function PaintPicker({ onPick }: { onPick: (paint: PaintRowData) => void }) {
  const t = useTranslations('recipes');
  const locale = useLocale();
  const [text, setText] = useState('');
  const [scope, setScope] = useState<PickerScope>('all');
  const q = useDebouncedValue(text.trim() || undefined, SEARCH_DELAY_MS);
  const filters = { ...NO_FILTERS, q };
  // Hooks cannot be skipped, so the two lists not in use are disabled by giving them no work: only the chosen one is read.
  const everything = useSearchPaints(filters, scope === 'all');
  const existences = usePaintCollection('existences', filters, scope === 'existences');
  const favorites = usePaintCollection('favorites', filters, scope === 'favorites');
  const source = scope === 'all' ? everything : scope === 'existences' ? existences : favorites;
  const wanted = scope !== 'all' || q !== undefined;
  const paints: PaintRowData[] = wanted ? (source.data?.pages[0]?.items ?? []).slice(0, PICKER_RESULT_COUNT) : [];

  return (
    <div className="flex flex-col gap-2" data-testid="paint-picker">
      <ToggleGroup aria-label={t('pickerScope')} variant="outline" size="sm" value={[scope]} onValueChange={(value) => value[0] && setScope(value[0] as PickerScope)}>
        {SCOPES.map((value) => (
          <ToggleGroupItem key={value} value={value} data-testid={`picker-scope-${value}`}>{t(`scope.${value}`)}</ToggleGroupItem>
        ))}
      </ToggleGroup>
      <Input type="search" aria-label={t('findPaint')} placeholder={t('findPaint')} maxLength={MAX_SEARCH_LENGTH} value={text} onChange={(event) => setText(event.target.value)} autoCapitalize="off" autoCorrect="off" spellCheck={false} enterKeyHint="search" data-testid="picker-search" />
      {wanted && source.isSuccess && paints.length === 0 && <p className="text-sm text-muted-foreground" data-testid="picker-empty">{scope === 'all' ? t('noPaints') : t(`noPaintsIn.${scope}`)}</p>}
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
