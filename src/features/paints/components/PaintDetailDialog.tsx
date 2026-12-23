'use client';

import { ArrowLeftIcon, ChevronDownIcon, FlaskConicalIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { recipeNewWithPaintRoute } from '@/config/routes';
import { QuantityStepper } from '@/features/inventory/components/QuantityStepper';
import { Link } from '@/i18n/navigation';
import { usePaintDetail } from '../api/usePaintDetail';
import { paintName, paintSubtitle } from '../lib/display';
import type { PaintDetail } from '../types';
import { LoadError } from './LoadError';
import { PaintToggles } from './PaintToggles';
import { Swatch } from './Swatch';

const POOR_MATCH = 'PoorMatch';

type Marks = { isFavorite: boolean; inExistences: boolean };
const NO_MARKS: Marks = { isFavorite: false, inExistences: false };

/**
 * The heart and the box in the dialog. It keeps its own copy of the marks, so they stay right when the list that
 * opened the dialog drops the paint (un-hearting it in Favorites removes the row) and can still be pressed again.
 * It follows the list again whenever the list's marks change. Not shown to a visitor who is not signed in.
 */
function DetailToggles({ paintId, marks }: { paintId: number; marks: Marks | undefined }) {
  const [current, setCurrent] = useState<Marks>(marks ?? NO_MARKS);
  const [seen, setSeen] = useState(marks);
  if (marks?.isFavorite !== seen?.isFavorite || marks?.inExistences !== seen?.inExistences) {
    setSeen(marks);
    if (marks) setCurrent(marks); // the list no longer has the paint: keep what was pressed
  }
  return (
    <div className="ml-auto flex shrink-0 items-center gap-1" data-testid="detail-toggles">
      <PaintToggles
        paintId={paintId}
        isFavorite={current.isFavorite}
        inExistences={current.inExistences}
        onToggled={(mark, value) => setCurrent((previous) => ({ ...previous, [mark]: value }))}
      />
    </div>
  );
}

/** The marks the dialog shows for a paint of a list: nothing when the list no longer has it (it was filtered out meanwhile). */
export function marksOf(paint: { isFavorite?: boolean | null; inExistences?: boolean | null } | undefined) {
  return paint ? { isFavorite: paint.isFavorite ?? false, inExistences: paint.inExistences ?? false } : undefined;
}

/**
 * "Similar in other brands": a button that opens the closest paints of the other brands (up to five, best first) with
 * how well each matches. Selecting a row opens that paint in the same dialog.
 */
function SimilarInOtherBrands({ matches, hasColor, onSelect }: {
  matches: NonNullable<PaintDetail['topEquivalencies']>;
  hasColor: boolean;
  onSelect: (paintId: number) => void;
}) {
  const t = useTranslations('paints');
  const [open, setOpen] = useState(false);
  if (!hasColor) return null;

  return (
    <div data-testid="similar-section">
      <Button variant="outline" size="sm" aria-expanded={open} onClick={() => setOpen((value) => !value)} data-testid="similar-toggle">
        {open ? t('detail.hideSimilar') : t('detail.showSimilar')}
        <ChevronDownIcon data-icon="inline-end" className={open ? 'rotate-180' : undefined} aria-hidden />
      </Button>
      {open && (
        <div className="mt-3" data-testid="similar-list">
          {matches.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('detail.noSimilar')}</p>
          ) : (
            <>
              {matches[0]?.matchQuality === POOR_MATCH && <p className="mb-2 text-sm text-muted-foreground">{t('detail.noCloseMatch')}</p>}
              <ul className="flex flex-col gap-1">
                {matches.map((match) => (
                  <li key={match.paintId}>
                    <button
                      type="button"
                      className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50"
                      onClick={() => onSelect(match.paintId)}
                      data-testid="similar-row"
                    >
                      <Swatch hex={match.hexCode} size="1.5rem" />
                      <span className="line-clamp-2 min-w-0 flex-1 break-words">
                        {match.name}
                        <span className="text-sm text-muted-foreground"> · {match.brand}</span>
                      </span>
                      <span className="shrink-0 text-sm tabular-nums">{t('detail.match', { confidence: Math.round(match.confidence) })}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * A paint's detail: its color, its bottles and the closest paints in other brands. Opened from a row. `pots` is how many
 * pots of it you own, given only for a paint in your Existences: the dialog is where the count is edited. `marks` says
 * whether the paint is a favorite and in your Existences (the list that opened the dialog knows); it shows the same heart
 * and box as the row, for someone signed in.
 */
export function PaintDetailDialog({ paintId, onClose, pots, marks }: {
  paintId?: number;
  onClose: () => void;
  pots?: number;
  marks?: { isFavorite: boolean; inExistences: boolean };
}) {
  const t = useTranslations('paints');
  const te = useTranslations('existences');
  const locale = useLocale();
  // Navigation stack for browsing "Similar in other brands" inside the same dialog; resets whenever the caller changes paintId.
  const [history, setHistory] = useState<number[]>([]);
  const [rootPaintId, setRootPaintId] = useState(paintId);
  if (paintId !== rootPaintId) {
    setRootPaintId(paintId);
    setHistory([]);
  }
  const activePaintId = history.length > 0 ? history[history.length - 1] : paintId;
  const isRoot = history.length === 0;
  const detail = usePaintDetail(activePaintId);
  const paint = detail.data;
  // Focus starts on the dialog itself, not on the heart: a focused toggle opens its tooltip, and "Remove from favorites" on open is noise.
  const popup = useRef<HTMLDivElement>(null);

  return (
    <Dialog open={paintId !== undefined} onOpenChange={(open) => !open && onClose()}>
      <DialogContent ref={popup} initialFocus={popup} tabIndex={-1} className="sm:max-w-lg">
        <DialogHeader>
          {!isRoot && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="-ml-2 self-start"
              onClick={() => setHistory((previous) => previous.slice(0, -1))}
              data-testid="detail-back"
            >
              <ArrowLeftIcon data-icon="inline-start" aria-hidden />
              {t('detail.back')}
            </Button>
          )}
          {/* The title is always there for screen readers; it shows the name once the paint has loaded. */}
          <DialogTitle className="font-heading text-lg">{paint ? paintName(paint, locale) : t('detail.loading')}</DialogTitle>
          {paint && <DialogDescription>{paintSubtitle(paint)}</DialogDescription>}
        </DialogHeader>
        {detail.isError && <LoadError onRetry={() => detail.refetch()} />}
        {!paint ? (
          !detail.isError && <Skeleton className="h-48 rounded-xl" />
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <Swatch hex={paint.hexCode} size="4rem" label={paint.hexCode ?? t('detail.noColor')} />
              <div className="flex flex-col gap-1.5">
                <span className="text-sm text-muted-foreground">
                  {paint.hexCode ? `${t('detail.hex')} ${paint.hexCode}` : t('detail.noColor')}
                  {paint.releasedYear ? ` · ${t('detail.released')} ${paint.releasedYear}` : ''}
                </span>
                <span className="flex gap-2">
                  {paint.finish && <Badge variant="info">{paint.finish}</Badge>}
                  {paint.isDiscontinued && <Badge variant="warning">{t('discontinued')}</Badge>}
                </span>
              </div>
              <DetailToggles key={paint.id} paintId={paint.id} marks={isRoot ? marks : undefined} />
            </div>

            <Button
              variant="outline"
              size="sm"
              className="self-start"
              nativeButton={false}
              render={<Link href={recipeNewWithPaintRoute(paint.id)} />}
              data-testid="add-to-recipe"
            >
              <FlaskConicalIcon data-icon="inline-start" aria-hidden />
              {t('detail.addToRecipe')}
            </Button>

            {isRoot && pots !== undefined && (
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-heading font-medium">{te('potsYouOwn')}</h3>
                <QuantityStepper paintId={paint.id} name={paintName(paint, locale)} quantity={pots} />
              </div>
            )}

            {(paint.packages?.length ?? 0) > 0 && (
              <div>
                <h3 className="mb-2 font-heading font-medium">{t('detail.bottles')}</h3>
                <ul className="flex flex-col gap-1">
                  {paint.packages?.map((bottle) => (
                    <li key={bottle.id} className="text-sm">
                      {[bottle.volumeMl ? t('detail.volume', { volume: bottle.volumeMl }) : null, bottle.packageCode].filter(Boolean).join(' · ')}
                      {bottle.barcode && (
                        <span className="text-muted-foreground">
                          {' · '}{t('detail.barcode')} {bottle.barcode}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <SimilarInOtherBrands
              key={paint.id}
              matches={paint.topEquivalencies ?? []}
              hasColor={Boolean(paint.hexCode)}
              onSelect={(nextId) => setHistory((previous) => [...previous, nextId])}
            />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
