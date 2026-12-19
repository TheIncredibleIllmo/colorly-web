'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { QuantityStepper } from '@/features/inventory/components/QuantityStepper';
import { usePaintDetail } from '../api/usePaintDetail';
import { paintName, paintSubtitle } from '../lib/display';
import { LoadError } from './LoadError';
import { Swatch } from './Swatch';

const POOR_MATCH = 'PoorMatch';

/**
 * A paint's detail: its color, its bottles and the closest paints in other brands. Opened from a row. `pots` is how many
 * pots of it you own, given only for a paint in your Existences: the dialog is where the count is edited.
 */
export function PaintDetailDialog({ paintId, onClose, pots }: { paintId?: number; onClose: () => void; pots?: number }) {
  const t = useTranslations('paints');
  const te = useTranslations('existences');
  const locale = useLocale();
  const detail = usePaintDetail(paintId);
  const paint = detail.data;

  return (
    <Dialog open={paintId !== undefined} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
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
            </div>

            {pots !== undefined && (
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
                          {bottle.barcodeDerived && ` (${t('detail.barcodeDerived')})`}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {paint.topEquivalencies !== undefined && paint.topEquivalencies.length > 0 && (
              <div>
                <h3 className="mb-2 font-heading font-medium">{t('detail.similar')}</h3>
                {paint.topEquivalencies[0]?.matchQuality === POOR_MATCH && (
                  <p className="mb-2 text-sm text-muted-foreground">{t('detail.noCloseMatch')}</p>
                )}
                <ul className="flex flex-col gap-2">
                  {paint.topEquivalencies.map((match) => (
                    <li key={match.paintId} className="flex items-center gap-2">
                      <Swatch hex={match.hexCode} size="1.5rem" />
                      <span className="line-clamp-2 min-w-0 flex-1 break-words">
                        {match.name}
                        <span className="text-sm text-muted-foreground"> · {match.brand}</span>
                      </span>
                      <span className="shrink-0 text-sm tabular-nums">{t('detail.match', { confidence: Math.round(match.confidence) })}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
