'use client';

import { FlaskConicalIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { PaintMarks } from '@/components/paint-marks';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { recipeNewWithPaintRoute } from '@/config/routes';
import { marksOf, PaintDetailDialog } from '@/features/paints/components/PaintDetailDialog';
import { Swatch } from '@/features/paints/components/Swatch';
import type { PaintMatch } from '@/features/paints/types';
import { Link } from '@/i18n/navigation';
import { MATCH_RESULT_COUNT } from '../constants';
import type { Rgb } from '../lib/extractColor';
import { hexOf } from '../lib/hexCode';
import { MixSuggestionsSection } from './MixSuggestionsSection';

/** The ranked matches with a confidence score each; a row opens the paint's details or starts a recipe with it. See docs/mvp-mockup-spec.md, screen 2. */
export function MatchResults({ matches, pending, measured }: { matches?: PaintMatch[]; pending: boolean; measured?: Rgb }) {
  const t = useTranslations('match');
  const [openPaintId, setOpenPaintId] = useState<number>();
  if (pending)
    return (
      <div className="flex flex-col gap-2" data-testid="match-loading">
        {Array.from({ length: MATCH_RESULT_COUNT }, (_, index) => <Skeleton key={index} className="h-24 rounded-xl" />)}
      </div>
    );
  if (!matches) return null;
  const openMatch = matches.find((match) => match.paintId === openPaintId);
  return (
    <>
      {matches.length === 0 ? (
        <p className="py-4 text-center text-muted-foreground">{t('noMatches')}</p>
      ) : (
        <ol className="flex flex-col" aria-label={t('results')} data-testid="match-results">
          {matches.map((match) => (
            <li key={match.paintId} className="flex items-center border-b py-2" data-testid="match-row">
              <button
                type="button"
                className="flex min-w-0 flex-1 items-center gap-3 rounded-xl pr-2 text-left outline-none hover:bg-muted/50 focus-visible:bg-muted/50"
                onClick={() => setOpenPaintId(match.paintId)}
                data-testid="match-open"
              >
                <Swatch hex={match.hexCode} size="row" />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5 py-1">
                  <span className="line-clamp-2 break-words font-medium">{match.name}</span>
                  <span className="line-clamp-2 break-words text-sm text-muted-foreground">{[match.brand, match.category].filter(Boolean).join(' · ')}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <Badge variant="info" data-testid="match-confidence">{t('confidence', { percent: Math.round(match.confidence) })}</Badge>
                    {match.isDiscontinued && <Badge variant="warning">{t('discontinued')}</Badge>}
                    <PaintMarks inExistences={match.inExistences} isFavorite={match.isFavorite} />
                  </span>
                </span>
              </button>
              <Button
                variant="ghost"
                size="icon-sm"
                className="mr-1 shrink-0"
                nativeButton={false}
                render={<Link href={recipeNewWithPaintRoute(match.paintId)} />}
                aria-label={t('addToRecipeOf', { name: match.name })}
                title={t('addToRecipe')}
                data-testid="match-add-to-recipe"
              >
                <FlaskConicalIcon aria-hidden />
              </Button>
            </li>
          ))}
        </ol>
      )}
      {measured && <MixSuggestionsSection key={hexOf(measured)} color={measured} />}
      <PaintDetailDialog paintId={openPaintId} onClose={() => setOpenPaintId(undefined)} marks={marksOf(openMatch)} />
    </>
  );
}
