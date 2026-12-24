'use client';

import { isAxiosError } from 'axios';
import { ApertureIcon, ArrowLeftIcon, ChevronDownIcon, FlaskConicalIcon, PaletteIcon, ShoppingCartIcon } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useLocale, useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { PaintMarks } from '@/components/paint-marks';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { colorWheelRoute, mixWithHexRoute, recipeNewWithPaintRoute, ROUTES } from '@/config/routes';
import { QuantityStepper } from '@/features/inventory/components/QuantityStepper';
import { useAddToShoppingList } from '@/features/shopping-list/api/useShoppingList';
import { Link } from '@/i18n/navigation';
import { usePaintDetail } from '../api/usePaintDetail';
import { usePaintHarmonies } from '../api/usePaintHarmonies';
import { HARMONY_MATCH_COUNT } from '../constants';
import { paintName, paintSubtitle } from '../lib/display';
import type { PaintDetail } from '../types';
import { LoadError } from './LoadError';
import { PaintToggles } from './PaintToggles';
import { Swatch } from './Swatch';

const POOR_MATCH = 'PoorMatch';
const HARMONY_KINDS = new Set(['Shadow', 'Highlight', 'Complementary', 'Triadic']);

type Marks = { isFavorite: boolean; inExistences: boolean };
const NO_MARKS: Marks = { isFavorite: false, inExistences: false };

/**
 * The heart, box and "Add to shopping list" button in the dialog. The heart and box keep their own copy of the marks,
 * so they stay right when the list that opened the dialog drops the paint. Signed-out visitors see "Add to shopping
 * list" as a link to the sign-in page.
 */
function DetailToggles({ paintId, marks }: { paintId: number; marks: Marks | undefined }) {
  const { status } = useSession();
  const ts = useTranslations('shoppingList');
  const addToShoppingList = useAddToShoppingList();
  const [current, setCurrent] = useState<Marks>(marks ?? NO_MARKS);
  const [seen, setSeen] = useState(marks);
  if (marks?.isFavorite !== seen?.isFavorite || marks?.inExistences !== seen?.inExistences) {
    setSeen(marks);
    if (marks) setCurrent(marks); // the list no longer has the paint: keep what was pressed
  }
  const signedIn = status === 'authenticated';
  return (
    <div className="ml-auto flex shrink-0 items-center gap-1" data-testid="detail-toggles">
      <PaintToggles
        paintId={paintId}
        isFavorite={current.isFavorite}
        inExistences={current.inExistences}
        onToggled={(mark, value) => setCurrent((previous) => ({ ...previous, [mark]: value }))}
      />
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger
            render={
              signedIn ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={ts('addToList')}
                  disabled={addToShoppingList.isPending}
                  onClick={() => addToShoppingList.mutate(paintId)}
                  data-testid="add-to-shopping-list"
                />
              ) : (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={ts('addToList')}
                  nativeButton={false}
                  render={<Link href={ROUTES.login} />}
                  data-testid="add-to-shopping-list"
                />
              )
            }
          >
            <ShoppingCartIcon aria-hidden />
          </TooltipTrigger>
          <TooltipContent>{ts('addToList')}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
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
                      className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50"
                      onClick={() => onSelect(match.paintId)}
                      data-testid="similar-row"
                    >
                      <Swatch hex={match.hexCode} />
                      <span className="line-clamp-2 min-w-0 flex-1 break-words">
                        {match.name}
                        <span className="text-sm text-muted-foreground"> · {match.brand}</span>
                      </span>
                      <PaintMarks inExistences={match.inExistences} isFavorite={match.isFavorite} />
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
 * "Shadow, highlight and contrast": collapsed until opened so GET /paints/{id}/harmonies is only called on demand.
 * Signed-in painters can filter to paints they already own.
 */
function PaintHarmoniesSection({ paintId, hexCode, onSelect }: {
  paintId: number;
  hexCode?: string | null;
  onSelect: (paintId: number) => void;
}) {
  const t = useTranslations('paints');
  const tw = useTranslations('wheel');
  const { status } = useSession();
  const signedIn = status === 'authenticated';
  const hasColor = Boolean(hexCode);
  const [open, setOpen] = useState(false);
  const [ownedOnly, setOwnedOnly] = useState(false);
  const effectiveOwned = signedIn && ownedOnly;
  const harmonies = usePaintHarmonies(paintId, { enabled: open && hasColor, owned: effectiveOwned });
  const rateLimited = harmonies.isError && isAxiosError(harmonies.error) && harmonies.error.response?.status === 429;

  if (!hasColor) return null;

  const harmonyLabel = (kind: string) =>
    HARMONY_KINDS.has(kind) ? t(`detail.harmonies.${kind}` as 'detail.harmonies.Shadow') : kind;

  return (
    <div data-testid="harmonies-section">
      <Button variant="outline" size="sm" aria-expanded={open} onClick={() => setOpen((value) => !value)} data-testid="harmonies-toggle">
        {t('detail.harmoniesTitle')}
        <ChevronDownIcon data-icon="inline-end" className={open ? 'rotate-180' : undefined} aria-hidden />
      </Button>
      {open && (
        <div className="mt-3 flex flex-col gap-3" data-testid="harmonies-list">
          {signedIn && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-sm">
                <Switch
                  checked={ownedOnly}
                  onCheckedChange={(checked) => setOwnedOnly(checked)}
                  data-testid="harmonies-owned-switch"
                />
                <span>{t('detail.harmoniesOwnedOnly')}</span>
              </label>
              {hexCode && (
                <Button
                  variant="outline"
                  size="sm"
                  nativeButton={false}
                  render={<Link href={colorWheelRoute(hexCode)} />}
                  data-testid="harmonies-open-wheel"
                >
                  <ApertureIcon data-icon="inline-start" aria-hidden />
                  {tw('openInWheel')}
                </Button>
              )}
            </div>
          )}
          {harmonies.isError && (
            rateLimited ? (
              <p className="text-sm text-destructive" role="alert">{t('detail.harmoniesRateLimit')}</p>
            ) : (
              <LoadError onRetry={() => harmonies.refetch()} />
            )
          )}
          {harmonies.isPending ? (
            <div className="flex flex-col gap-2" data-testid="harmonies-loading">
              <Skeleton className="h-16 rounded-lg" />
              <Skeleton className="h-16 rounded-lg" />
            </div>
          ) : harmonies.data && harmonies.data.length > 0 ? (
            <ul className="flex flex-col gap-3">
              {harmonies.data.map((harmony, index) => (
                <li key={`${harmony.kind}-${index}`} className="flex flex-col gap-1.5" data-testid="harmony-group">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Swatch hex={harmony.targetHex} size="sm" label={harmony.targetHex} />
                    <span>{harmonyLabel(harmony.kind)}</span>
                  </div>
                  {harmony.matches.length === 0 ? (
                    <p className="pl-10 text-xs text-muted-foreground">
                      {effectiveOwned ? t('detail.harmoniesOwnedEmpty') : t('detail.harmoniesEmpty')}
                    </p>
                  ) : (
                    <ul className="flex flex-col gap-1 pl-2">
                      {harmony.matches.slice(0, HARMONY_MATCH_COUNT).map((match) => (
                        <li key={match.paintId}>
                          <button
                            type="button"
                            className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50"
                            onClick={() => onSelect(match.paintId)}
                            data-testid="harmony-row"
                          >
                            <Swatch hex={match.hexCode} />
                            <span className="line-clamp-2 min-w-0 flex-1 break-words text-sm">
                              {match.name}
                              <span className="text-muted-foreground"> · {match.brand}</span>
                            </span>
                            <PaintMarks inExistences={match.inExistences} isFavorite={match.isFavorite} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          ) : !harmonies.isError ? (
            <p className="text-sm text-muted-foreground">
              {effectiveOwned ? t('detail.harmoniesOwnedEmpty') : t('detail.harmoniesEmpty')}
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}

/**
 * A paint's detail: its color, its bottles, the closest paints in other brands and color harmonies. Opened from a row.
 * `pots` is how many pots of it you own, given only for a paint in your Existences: the dialog is where the count is
 * edited. `marks` says whether the paint is a favorite and in your Existences (the list that opened the dialog knows);
 * it shows the same heart and box as the row, for someone signed in.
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
  const { status } = useSession();
  const signedIn = status === 'authenticated';
  // Navigation stack for browsing similar paints and harmonies inside the same dialog; resets whenever paintId changes.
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
      <DialogContent ref={popup} initialFocus={popup} tabIndex={-1} className="max-h-[min(85dvh,calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-2rem))] overflow-y-auto sm:max-w-lg">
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
          !detail.isError && <Skeleton className="h-60 rounded-xl" />
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-3">
              <Swatch hex={paint.hexCode} size="band" label={paint.hexCode ?? t('detail.noColor')} />
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <span className="text-sm text-muted-foreground">
                    {paint.hexCode ? `${t('detail.hex')} ${paint.hexCode}` : t('detail.noColor')}
                    {paint.releasedYear ? ` · ${t('detail.released')} ${paint.releasedYear}` : ''}
                  </span>
                  {(paint.finish || paint.isDiscontinued) && (
                    <span className="flex flex-wrap gap-2">
                      {paint.finish && <Badge variant="info">{paint.finish}</Badge>}
                      {paint.isDiscontinued && <Badge variant="warning">{t('discontinued')}</Badge>}
                    </span>
                  )}
                </div>
                <DetailToggles key={paint.id} paintId={paint.id} marks={isRoot ? marks : undefined} />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={<Link href={recipeNewWithPaintRoute(paint.id)} />}
                data-testid="add-to-recipe"
              >
                <FlaskConicalIcon data-icon="inline-start" aria-hidden />
                {t('detail.addToRecipe')}
              </Button>
              {signedIn && paint.hexCode && (
                <Button
                  variant="outline"
                  size="sm"
                  nativeButton={false}
                  render={<Link href={mixWithHexRoute(paint.hexCode)} />}
                  data-testid="mix-this-color"
                >
                  <PaletteIcon data-icon="inline-start" aria-hidden />
                  {t('detail.mixThisColor')}
                </Button>
              )}
            </div>

            {isRoot && pots !== undefined && (
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-heading font-medium">{te('potsYouOwn')}</h3>
                <QuantityStepper paintId={paint.id} name={paintName(paint, locale)} quantity={pots} />
              </div>
            )}

            {((paint.packages?.length ?? 0) > 0 || (paint.otherBarcodes?.length ?? 0) > 0) && (
              <div>
                {(paint.packages?.length ?? 0) > 0 && (
                  <>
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
                  </>
                )}
                {(paint.otherBarcodes?.length ?? 0) > 0 && (
                  <p className="mt-1.5 text-xs text-muted-foreground" data-testid="other-barcodes">
                    {t('detail.otherBarcodes', { barcodes: paint.otherBarcodes!.join(', ') })}
                  </p>
                )}
              </div>
            )}

            <SimilarInOtherBrands
              key={`similar-${paint.id}`}
              matches={paint.topEquivalencies ?? []}
              hasColor={Boolean(paint.hexCode)}
              onSelect={(nextId) => setHistory((previous) => [...previous, nextId])}
            />

            <PaintHarmoniesSection
              key={`harmonies-${paint.id}`}
              paintId={paint.id}
              hexCode={paint.hexCode}
              onSelect={(nextId) => setHistory((previous) => [...previous, nextId])}
            />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
