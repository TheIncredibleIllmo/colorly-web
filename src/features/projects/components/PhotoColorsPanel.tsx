'use client';

import { ApertureIcon, BookmarkPlusIcon, CheckIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { PaintMarks } from '@/components/paint-marks';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { colorWheelRoute } from '@/config/routes';
import { useMatchColors } from '@/features/camera-match/api/useMatchColors';
import { LoadError } from '@/features/paints/components/LoadError';
import { Swatch } from '@/features/paints/components/Swatch';
import { useDebouncedValue } from '@/features/paints/hooks/useDebouncedValue';
import type { PaintMatch } from '@/features/paints/types';
import { Link } from '@/i18n/navigation';
import {
  MAX_PHOTO_COLORS,
  PHOTO_MATCH_COUNT,
  PHOTO_MATCH_DEBOUNCE_MS,
  type ProjectStage,
} from '../constants';
import type { Project, ProjectPhoto } from '../types';
import { PhotoSavedColorsList } from './PhotoSavedColorsList';

/**
 * Right/bottom scrollable panel inside ProjectPhotoDialog: shows the current sampled color, its 5 closest paints
 * (debounced while dragging, with "Only paints I own"), and delegates kept colors to PhotoSavedColorsList.
 */
export function PhotoColorsPanel({
  project,
  photo,
  activeHex,
  selectedColorIndex,
  onKeepColor,
  onUsePaint,
  onSelectColor,
  onRemoveColor,
  onAddToSteps,
  addingStep,
  onOpenPaint,
}: {
  project: Project;
  photo: ProjectPhoto;
  activeHex: string | null;
  selectedColorIndex: number | null;
  onKeepColor: () => void;
  onUsePaint: (match: PaintMatch) => void;
  onSelectColor: (index: number) => void;
  onRemoveColor: (index: number) => void;
  onAddToSteps: (stage: ProjectStage, paintId: number) => void;
  addingStep: boolean;
  onOpenPaint: (match: PaintMatch) => void;
}) {
  const t = useTranslations('projects.photos');
  const tw = useTranslations('wheel');
  const [ownedOnly, setOwnedOnly] = useState(false);

  const debouncedHex = useDebouncedValue(activeHex, PHOTO_MATCH_DEBOUNCE_MS);
  const matchesQuery = useMatchColors(debouncedHex ? [debouncedHex] : [], {
    ownedOnly,
    take: PHOTO_MATCH_COUNT,
  });
  const matches = matchesQuery.data?.[0]?.matches;

  const isAtColorLimit = photo.colors.length >= MAX_PHOTO_COLORS;
  const canKeepCurrent = Boolean(activeHex) && selectedColorIndex === null && !isAtColorLimit;

  return (
    <div className="flex min-w-0 flex-col gap-5 p-4">
      <section className="flex flex-col gap-3" aria-label={t('currentColor')} data-testid="photo-current-color">
        {!activeHex ? (
          <p className="rounded-xl border border-dashed p-3 text-sm text-muted-foreground" data-testid="photo-tap-prompt">
            {t('tapPrompt')}
          </p>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <span
                className="size-14 shrink-0 rounded-xl border"
                style={{ backgroundColor: activeHex }}
                role="img"
                aria-label={activeHex}
                data-testid="photo-active-swatch"
              />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-xs text-muted-foreground">{t('currentColor')}</span>
                <span className="font-mono text-base font-semibold" data-testid="photo-active-hex">
                  {activeHex}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant={selectedColorIndex === null ? 'default' : 'secondary'}
                className="min-h-10"
                disabled={!canKeepCurrent}
                onClick={onKeepColor}
                data-testid="keep-photo-color"
              >
                {selectedColorIndex !== null ? (
                  <>
                    <CheckIcon data-icon="inline-start" aria-hidden />
                    {t('colorSaved')}
                  </>
                ) : (
                  <>
                    <BookmarkPlusIcon data-icon="inline-start" aria-hidden />
                    {t('keepColor')}
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                className="min-h-10"
                nativeButton={false}
                render={<Link href={colorWheelRoute(activeHex)} />}
                data-testid="open-in-color-wheel"
              >
                <ApertureIcon data-icon="inline-start" aria-hidden />
                {tw('openInWheel')}
              </Button>
            </div>

            {isAtColorLimit && selectedColorIndex === null && (
              <p className="text-xs text-muted-foreground" data-testid="photo-colors-limit">
                {t('maxColorsReached', { max: MAX_PHOTO_COLORS })}
              </p>
            )}
          </>
        )}
      </section>

      {activeHex && (
        <section className="flex flex-col gap-3 border-t pt-4" data-testid="photo-closest-paints">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-heading text-sm font-semibold">{t('closestPaints')}</h3>
            <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm">
              <Switch
                checked={ownedOnly}
                onCheckedChange={(checked) => setOwnedOnly(checked)}
                data-testid="photo-owned-only"
              />
              <span>{t('ownedOnly')}</span>
            </label>
          </div>

          {matchesQuery.isError && <LoadError onRetry={() => matchesQuery.refetch()} />}

          {matchesQuery.isPending ? (
            <div className="flex flex-col gap-2" data-testid="photo-matches-loading">
              {Array.from({ length: PHOTO_MATCH_COUNT }, (_, index) => (
                <Skeleton key={index} className="h-16 rounded-lg" />
              ))}
            </div>
          ) : matches && matches.length === 0 ? (
            <p className="text-sm text-muted-foreground" data-testid="photo-matches-empty">
              {ownedOnly ? t('noOwnedMatches') : t('noMatches')}
            </p>
          ) : matches ? (
            <ol className="flex flex-col gap-2">
              {matches.map((match) => (
                <li
                  key={match.paintId}
                  className="flex flex-col gap-2 rounded-xl border p-2.5"
                  data-testid="photo-match-row"
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <Swatch hex={match.hexCode} size="md" />
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <button
                        type="button"
                        onClick={() => onOpenPaint(match)}
                        className="line-clamp-2 min-h-6 text-left text-sm font-medium break-words outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                        data-testid="photo-match-paint-name"
                      >
                        {match.name}
                      </button>
                      <span className="truncate text-xs text-muted-foreground">{match.brand}</span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="info" data-testid="photo-match-confidence">
                          {t('confidence', { percent: Math.round(match.confidence) })}
                        </Badge>
                        {match.isDiscontinued && <Badge variant="warning">{t('discontinued')}</Badge>}
                        <PaintMarks inExistences={match.inExistences} isFavorite={match.isFavorite} />
                      </div>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-10 w-full"
                    disabled={selectedColorIndex === null && isAtColorLimit}
                    onClick={() => onUsePaint(match)}
                    data-testid="use-this-paint"
                  >
                    {t('useThisPaint')}
                  </Button>
                </li>
              ))}
            </ol>
          ) : null}
        </section>
      )}

      <PhotoSavedColorsList
        project={project}
        photo={photo}
        selectedColorIndex={selectedColorIndex}
        onSelectColor={onSelectColor}
        onRemoveColor={onRemoveColor}
        onAddToSteps={onAddToSteps}
        addingStep={addingStep}
      />
    </div>
  );
}
