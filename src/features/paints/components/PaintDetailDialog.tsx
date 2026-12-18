'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Dialog } from 'primereact/dialog';
import { Skeleton } from 'primereact/skeleton';
import { Tag } from 'primereact/tag';
import { usePaintDetail } from '../api/usePaintDetail';
import { paintName, paintSubtitle } from '../lib/display';
import { LoadError } from './LoadError';
import { Swatch } from './Swatch';

const POOR_MATCH = 'PoorMatch';

/** A paint's detail: its color, its bottles and the closest paints in other brands. Opened from a row. */
export function PaintDetailDialog({ paintId, onClose }: { paintId?: number; onClose: () => void }) {
  const t = useTranslations('paints');
  const locale = useLocale();
  const detail = usePaintDetail(paintId);
  const paint = detail.data;

  return (
    <Dialog
      visible={paintId !== undefined}
      onHide={onClose}
      header={paint ? paintName(paint, locale) : ' '}
      style={{ width: 'min(32rem, 95vw)' }}
      dismissableMask
      draggable={false}
    >
      {detail.isError && <LoadError onRetry={() => detail.refetch()} />}
      {!paint ? (
        !detail.isError && <Skeleton height="12rem" />
      ) : (
        <div className="flex flex-column gap-3">
          <div className="flex align-items-center gap-3">
            <Swatch hex={paint.hexCode} size="4rem" label={paint.hexCode ?? t('detail.noColor')} />
            <div className="flex flex-column gap-1">
              <span>{paintSubtitle(paint)}</span>
              <span className="text-color-secondary text-sm">
                {paint.hexCode ? `${t('detail.hex')} ${paint.hexCode}` : t('detail.noColor')}
                {paint.releasedYear ? ` · ${t('detail.released')} ${paint.releasedYear}` : ''}
              </span>
              <span className="flex gap-2">
                {paint.finish && <Tag value={paint.finish} severity="info" />}
                {paint.isDiscontinued && <Tag value={t('discontinued')} severity="warning" />}
              </span>
            </div>
          </div>

          {(paint.packages?.length ?? 0) > 0 && (
            <div>
              <h3 className="text-base mt-0 mb-2">{t('detail.bottles')}</h3>
              <ul className="list-none m-0 p-0 flex flex-column gap-1">
                {paint.packages?.map((bottle) => (
                  <li key={bottle.id} className="text-sm">
                    {[bottle.volumeMl ? t('detail.volume', { volume: bottle.volumeMl }) : null, bottle.packageCode].filter(Boolean).join(' · ')}
                    {bottle.barcode && (
                      <span className="text-color-secondary">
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
              <h3 className="text-base mt-0 mb-2">{t('detail.similar')}</h3>
              {paint.topEquivalencies[0]?.matchQuality === POOR_MATCH && (
                <p className="text-color-secondary text-sm mt-0">{t('detail.noCloseMatch')}</p>
              )}
              <ul className="list-none m-0 p-0 flex flex-column gap-2">
                {paint.topEquivalencies.map((match) => (
                  <li key={match.paintId} className="flex align-items-center gap-2">
                    <Swatch hex={match.hexCode} size="1.5rem" />
                    <span className="flex-1">
                      {match.name}
                      <span className="text-color-secondary text-sm"> · {match.brand}</span>
                    </span>
                    <span className="text-sm">{t('detail.match', { confidence: Math.round(match.confidence) })}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </Dialog>
  );
}
