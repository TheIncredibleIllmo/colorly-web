'use client';

import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Swatch } from '@/features/paints/components/Swatch';
import type { PaintMatch } from '@/features/paints/types';
import { MATCH_RESULT_COUNT } from '../constants';

/** The ranked matches with a confidence score each. See docs/mvp-mockup-spec.md, screen 2. */
export function MatchResults({ matches, pending }: { matches?: PaintMatch[]; pending: boolean }) {
  const t = useTranslations('match');
  if (pending)
    return (
      <div className="flex flex-col gap-2" data-testid="match-loading">
        {Array.from({ length: MATCH_RESULT_COUNT }, (_, index) => <Skeleton key={index} className="h-14" />)}
      </div>
    );
  if (!matches) return null;
  if (matches.length === 0) return <p className="py-4 text-center text-muted-foreground">{t('noMatches')}</p>;
  return (
    <ol className="flex flex-col" aria-label={t('results')} data-testid="match-results">
      {matches.map((match) => (
        <li key={match.paintId} className="flex items-center gap-3 border-b px-2 py-3" data-testid="match-row">
          <Swatch hex={match.hexCode} />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="line-clamp-2 break-words font-medium">{match.name}</span>
            <span className="line-clamp-2 break-words text-sm text-muted-foreground">{[match.brand, match.category].filter(Boolean).join(' · ')}</span>
          </span>
          {match.isDiscontinued && <Badge variant="warning">{t('discontinued')}</Badge>}
          <Badge variant="info" data-testid="match-confidence">{t('confidence', { percent: Math.round(match.confidence) })}</Badge>
        </li>
      ))}
    </ol>
  );
}
