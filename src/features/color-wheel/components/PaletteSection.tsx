'use client';

import { isAxiosError } from 'axios';
import { CheckIcon, FolderPlusIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';
import { PaintMarks } from '@/components/paint-marks';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { projectNewWithPaintsRoute } from '@/config/routes';
import type { ColorMatches } from '@/features/camera-match/api/useMatchColors';
import { LoadError } from '@/features/paints/components/LoadError';
import { marksOf, PaintDetailDialog } from '@/features/paints/components/PaintDetailDialog';
import { Swatch } from '@/features/paints/components/Swatch';
import { paintName } from '@/features/paints/lib/display';
import type { PaintMatch } from '@/features/paints/types';
import { Link } from '@/i18n/navigation';
import { MATCHES_PER_COLOR } from '../constants';
import type { HarmonyColor } from '../lib/harmonies';
import { uniquePaintIds } from '../lib/wheelGeometry';

interface PaletteSectionProps {
  palette: readonly HarmonyColor[];
  matchesData: ColorMatches[] | undefined;
  isPending: boolean;
  isPlaceholderData: boolean;
  isError: boolean;
  error: unknown;
  ownedOnly: boolean;
  onOwnedOnlyChange: (value: boolean) => void;
  onRetry: () => void;
}

type LocalizedPaintMatch = PaintMatch & { nameEs?: string | null };

/** Palette swatch strip (tap to copy hex), owned-only toggle, per-color paint matches, and project hand-off. */
export function PaletteSection({
  palette,
  matchesData,
  isPending,
  isPlaceholderData,
  isError,
  error,
  ownedOnly,
  onOwnedOnlyChange,
  onRetry,
}: PaletteSectionProps) {
  const t = useTranslations('wheel');
  const locale = useLocale();
  const [chosenBySlot, setChosenBySlot] = useState<Record<string, number>>({});
  const [openPaintId, setOpenPaintId] = useState<number>();

  const matchesByHex = new Map<string, PaintMatch[]>();
  for (const entry of matchesData ?? []) {
    matchesByHex.set(entry.hexCode.toUpperCase(), entry.matches);
  }

  const slotData = palette.map((item, index) => {
    const slotKey = `${index}-${item.hex.toUpperCase()}`;
    const matches = matchesByHex.get(item.hex.toUpperCase());
    const override = chosenBySlot[slotKey];
    const selectedPaintId =
      override !== undefined && matches?.some((match) => match.paintId === override)
        ? override
        : matches?.[0]?.paintId;
    return { item, index, slotKey, matches, selectedPaintId };
  });

  const allLoaded = slotData.every((slot) => slot.matches !== undefined);
  const allOwnedEmpty = ownedOnly && allLoaded && slotData.every((slot) => (slot.matches?.length ?? 0) === 0);
  const selectedPaintIds = uniquePaintIds(slotData.map((slot) => slot.selectedPaintId));
  const rateLimited = isError && isAxiosError(error) && error.response?.status === 429;

  const openMatch = (matchesData ?? [])
    .flatMap((entry) => entry.matches)
    .find((match) => match.paintId === openPaintId);

  const copyHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      toast.success(t('copiedHex', { hex }));
    } catch {
      toast.error(t('copyError'));
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-5" data-testid="wheel-palette-section">
      {/* SwatchStrip-like row of 4rem blocks; tapping any color copies its hex. */}
      <div className="flex flex-col gap-2">
        <h2 className="font-heading text-sm font-medium">{t('paletteTitle')}</h2>
        <div className="flex w-full gap-1.5" data-testid="wheel-palette-strip">
          {palette.map((item, index) => {
            const roleLabel = t(`roles.${item.role}`);
            return (
              <button
                key={`${item.role}-${index}`}
                type="button"
                onClick={() => copyHex(item.hex)}
                aria-label={t('copyHexLabel', { role: roleLabel, hex: item.hex })}
                className="group flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl text-center outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                data-testid={`wheel-palette-swatch-${index}`}
                data-hex={item.hex}
              >
                <span
                  className="h-16 w-full rounded-xl border transition-transform group-active:scale-[0.98] motion-reduce:transition-none"
                  style={{ backgroundColor: item.hex }}
                  aria-hidden="true"
                />
                <span className="max-w-full truncate font-mono text-[11px] font-medium tabular-nums sm:text-xs">
                  {item.hex}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <label className="flex min-h-10 cursor-pointer items-center gap-2.5 self-start text-sm">
        <Switch
          checked={ownedOnly}
          onCheckedChange={(checked) => onOwnedOnlyChange(checked)}
          data-testid="wheel-owned-switch"
        />
        <span>{t('ownedOnly')}</span>
      </label>

      {isError && (
        rateLimited ? (
          <p className="text-sm text-destructive" role="alert" data-testid="wheel-matches-rate-limit">
            {t('rateLimit')}
          </p>
        ) : (
          <LoadError onRetry={onRetry} />
        )
      )}

      {isPending && !matchesData ? (
        <div className="flex flex-col gap-5" data-testid="wheel-matches-loading">
          {palette.map((item, index) => (
            <div key={`${item.role}-${index}`} className="flex flex-col gap-2">
              <Skeleton className="h-8 w-44 rounded-lg" />
              {Array.from({ length: MATCHES_PER_COLOR }, (_, rowIndex) => (
                <Skeleton key={rowIndex} className="h-18 w-full rounded-xl" />
              ))}
            </div>
          ))}
        </div>
      ) : allOwnedEmpty ? (
        <div
          className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-5 text-center"
          data-testid="wheel-owned-empty"
        >
          <p className="text-sm text-muted-foreground">{t('ownedEmpty')}</p>
          <Button
            type="button"
            variant="outline"
            className="min-h-10"
            onClick={() => onOwnedOnlyChange(false)}
            data-testid="wheel-owned-show-all"
          >
            {t('showAllPaints')}
          </Button>
        </div>
      ) : (
        <div
          className={`flex flex-col gap-5 transition-opacity motion-reduce:transition-none ${isPlaceholderData ? 'opacity-70' : ''}`}
          data-testid="wheel-palette-groups"
        >
          {slotData.map(({ item, index, slotKey, matches, selectedPaintId }) => {
            const roleLabel = t(`roles.${item.role}`);
            return (
              <section
                key={`${item.role}-${index}`}
                className="flex flex-col gap-2"
                data-testid="wheel-palette-group"
              >
                <div className="flex items-center gap-2">
                  <Swatch hex={item.hex} size="sm" label={item.hex} />
                  <h3 className="font-heading text-sm font-medium">{roleLabel}</h3>
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">{item.hex}</span>
                </div>

                {matches === undefined ? (
                  <div className="flex flex-col gap-2" data-testid="wheel-group-loading">
                    {Array.from({ length: MATCHES_PER_COLOR }, (_, rowIndex) => (
                      <Skeleton key={rowIndex} className="h-18 w-full rounded-xl" />
                    ))}
                  </div>
                ) : matches.length === 0 ? (
                  <p className="py-2 text-sm text-muted-foreground" data-testid="wheel-group-empty">
                    {ownedOnly ? t('groupOwnedEmpty') : t('groupEmpty')}
                  </p>
                ) : (
                  <ul
                    role="radiogroup"
                    aria-label={t('paintsForRole', { role: roleLabel })}
                    className="flex flex-col"
                  >
                    {matches.map((match) => {
                      const localizedName = paintName(match as LocalizedPaintMatch, locale);
                      const isSelected = selectedPaintId === match.paintId;
                      return (
                        <li
                          key={match.paintId}
                          role="none"
                          className="flex items-center gap-1.5 border-b py-2 last:border-b-0"
                          data-testid="wheel-match-row"
                        >
                          <button
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            aria-label={t('choosePaintForRole', { name: localizedName, role: roleLabel })}
                            onClick={() => setChosenBySlot((prev) => ({ ...prev, [slotKey]: match.paintId }))}
                            className="flex size-10 shrink-0 items-center justify-center rounded-lg outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50"
                            data-testid="wheel-match-select"
                          >
                            <span
                              className={`flex size-5 items-center justify-center rounded-full border-2 transition-colors motion-reduce:transition-none ${
                                isSelected
                                  ? 'border-primary bg-primary text-primary-foreground'
                                  : 'border-muted-foreground/50 bg-background'
                              }`}
                              aria-hidden="true"
                            >
                              {isSelected && <CheckIcon className="size-3 stroke-[3]" />}
                            </span>
                          </button>

                          <button
                            type="button"
                            className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-xl px-1.5 py-1 text-left outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50"
                            onClick={() => setOpenPaintId(match.paintId)}
                            data-testid="wheel-match-open"
                          >
                            <Swatch hex={match.hexCode} size="md" />
                            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                              <span className="line-clamp-2 break-words text-sm font-medium">{localizedName}</span>
                              <span className="line-clamp-2 break-words text-xs text-muted-foreground">
                                {[match.brand, match.category].filter(Boolean).join(' · ')}
                              </span>
                              <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                                <Badge variant="info" data-testid="wheel-match-confidence">
                                  {t('confidence', { percent: Math.round(match.confidence) })}
                                </Badge>
                                {match.isDiscontinued && <Badge variant="warning">{t('discontinued')}</Badge>}
                                <PaintMarks inExistences={match.inExistences} isFavorite={match.isFavorite} />
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}

      <div className="pt-1">
        {selectedPaintIds.length > 0 ? (
          <Button
            variant="default"
            size="lg"
            className="min-h-11 w-full sm:w-auto"
            nativeButton={false}
            render={<Link href={projectNewWithPaintsRoute(selectedPaintIds)} />}
            data-testid="wheel-new-project"
          >
            <FolderPlusIcon data-icon="inline-start" aria-hidden />
            {t('newProject')}
          </Button>
        ) : (
          <Button
            type="button"
            variant="default"
            size="lg"
            className="min-h-11 w-full sm:w-auto"
            disabled
            data-testid="wheel-new-project"
          >
            <FolderPlusIcon data-icon="inline-start" aria-hidden />
            {t('newProject')}
          </Button>
        )}
      </div>

      <PaintDetailDialog paintId={openPaintId} onClose={() => setOpenPaintId(undefined)} marks={marksOf(openMatch)} />
    </div>
  );
}
