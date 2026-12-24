'use client';

import { ApertureIcon, FlaskConicalIcon, LoaderCircleIcon, MinusIcon, PlusIcon, XIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { RecipesSwitch } from '@/components/recipes-switch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { colorWheelRoute, MIX_HEX_PARAM, recipeNewWithMixRoute } from '@/config/routes';
import { MatchResults } from '@/features/camera-match/components/MatchResults';
import { MixSuggestionsSection } from '@/features/camera-match/components/MixSuggestionsSection';
import { normalizeHex, parseHex } from '@/features/camera-match/lib/hexCode';
import { LoadError } from '@/features/paints/components/LoadError';
import { Swatch } from '@/features/paints/components/Swatch';
import { paintName, paintSubtitle } from '@/features/paints/lib/display';
import type { PaintRowData } from '@/features/paints/types';
import { PaintPicker } from '@/features/recipes/components/PaintPicker';
import { Link } from '@/i18n/navigation';
import { useMixPaints } from '../api/useMixPaints';
import {
  DEFAULT_MIX_PARTS,
  DEFAULT_TARGET_PICKER_HEX,
  MAX_MIX_PAINTS,
  MAX_MIX_PARTS,
  MIN_MIX_PAINTS,
  MIN_MIX_PARTS,
} from '../constants';
import { toRecipeMixIngredients } from '../lib/mixMath';

type MixMode = 'combine' | 'reach';

type SelectedMixPaint = {
  paintId: number;
  name: string;
  subtitle: string;
  hexCode: string;
  parts: number;
};

/** Combine 2 to 6 paints with drop counts, see the estimated mixed color and closest catalog paints, or save as a recipe. */
function CombinePaintsPanel() {
  const t = useTranslations('mix');
  const tw = useTranslations('wheel');
  const locale = useLocale();
  const [paints, setPaints] = useState<SelectedMixPaint[]>([]);
  const [notice, setNotice] = useState<'duplicate' | 'noColor' | null>(null);

  const queryInput = useMemo(
    () => paints.map((paint) => ({ paintId: paint.paintId, parts: paint.parts })),
    [paints],
  );
  const mix = useMixPaints(queryInput);
  const ready = paints.length >= MIN_MIX_PAINTS;
  const recipeHref = useMemo(() => recipeNewWithMixRoute(toRecipeMixIngredients(paints)), [paints]);

  const addPaint = (paint: PaintRowData) => {
    if (paints.length >= MAX_MIX_PAINTS) return;
    if (!paint.hexCode) {
      setNotice('noColor');
      return;
    }
    if (paints.some((item) => item.paintId === paint.id)) {
      setNotice('duplicate');
      return;
    }
    setNotice(null);
    setPaints((current) => [
      ...current,
      {
        paintId: paint.id,
        name: paintName(paint, locale),
        subtitle: paintSubtitle(paint),
        hexCode: paint.hexCode as string,
        parts: DEFAULT_MIX_PARTS,
      },
    ]);
  };

  const adjustParts = (paintId: number, delta: number) => {
    setPaints((current) =>
      current.map((paint) => {
        if (paint.paintId !== paintId) return paint;
        const next = Math.min(MAX_MIX_PARTS, Math.max(MIN_MIX_PARTS, paint.parts + delta));
        return { ...paint, parts: next };
      }),
    );
  };

  const removePaint = (paintId: number) => {
    setNotice(null);
    setPaints((current) => current.filter((paint) => paint.paintId !== paintId));
  };

  return (
    <div className="flex flex-col gap-4" data-testid="mix-combine-panel">
      <p className="text-sm text-muted-foreground">{t('combineHint')}</p>

      {paints.length > 0 && (
        <div className="flex flex-col gap-2">
          <ol className="flex flex-col gap-2" data-testid="mix-paint-list">
            {paints.map((paint) => (
              <li
                key={paint.paintId}
                className="flex items-center gap-3 rounded-lg border px-2.5 py-2"
                data-testid="mix-paint-row"
              >
                <Swatch hex={paint.hexCode} />
                <div className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{paint.name}</span>
                  {paint.subtitle && (
                    <span className="block truncate text-xs text-muted-foreground">{paint.subtitle}</span>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1" data-testid="mix-parts-stepper">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    disabled={paint.parts <= MIN_MIX_PARTS}
                    aria-label={t('decreaseParts', { name: paint.name })}
                    onClick={() => adjustParts(paint.paintId, -1)}
                    data-testid="mix-parts-decrease"
                  >
                    <MinusIcon aria-hidden />
                  </Button>
                  <span
                    className="min-w-7 text-center text-sm font-medium tabular-nums"
                    aria-label={t('partsOf', { name: paint.name, parts: paint.parts })}
                    data-testid="mix-parts-value"
                  >
                    {paint.parts}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    disabled={paint.parts >= MAX_MIX_PARTS}
                    aria-label={t('increaseParts', { name: paint.name })}
                    onClick={() => adjustParts(paint.paintId, 1)}
                    data-testid="mix-parts-increase"
                  >
                    <PlusIcon aria-hidden />
                  </Button>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t('removePaint', { name: paint.name })}
                  onClick={() => removePaint(paint.paintId)}
                  data-testid="mix-paint-remove"
                >
                  <XIcon aria-hidden />
                </Button>
              </li>
            ))}
          </ol>
          <span className="text-xs text-muted-foreground tabular-nums" data-testid="mix-paints-count">
            {t('paintsCount', { count: paints.length, max: MAX_MIX_PAINTS })}
          </span>
        </div>
      )}

      {paints.length < MAX_MIX_PAINTS && <PaintPicker onPick={addPaint} />}

      {notice === 'duplicate' && (
        <p className="text-sm text-destructive" role="alert" data-testid="mix-paint-duplicate">
          {t('duplicatePaint')}
        </p>
      )}
      {notice === 'noColor' && (
        <p className="text-sm text-destructive" role="alert" data-testid="mix-paint-no-color">
          {t('noColorPaint')}
        </p>
      )}

      {!ready && (
        <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground" data-testid="mix-need-more">
          {paints.length === 0 ? t('needTwoPaints') : t('needOneMorePaint')}
        </p>
      )}

      {ready && mix.isError && !mix.data && <LoadError onRetry={() => mix.refetch()} />}

      {ready && mix.isPending && !mix.data && (
        <div className="flex flex-col gap-3" data-testid="mix-loading">
          <Skeleton className="h-32 rounded-lg" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
      )}

      {ready && mix.data && (
        <div
          className={`flex flex-col gap-4 transition-opacity ${mix.isPlaceholderData ? 'opacity-70' : ''}`}
          data-testid="mix-result"
        >
          <div className="flex flex-col gap-3 rounded-lg border p-4">
            <div className="flex items-center gap-4">
              <Swatch hex={mix.data.hexCode} size="lg" label={mix.data.hexCode} />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-lg font-semibold tabular-nums" data-testid="mix-result-hex">
                    {mix.data.hexCode}
                  </span>
                  {mix.isFetching && (
                    <LoaderCircleIcon className="size-4 animate-spin text-muted-foreground" aria-hidden />
                  )}
                </div>
                <p className="text-xs text-muted-foreground" data-testid="mix-result-estimate">
                  {t('estimateNote')}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-10"
                nativeButton={false}
                render={<Link href={recipeHref} />}
                data-testid="mix-combine-save-recipe"
              >
                <FlaskConicalIcon data-icon="inline-start" aria-hidden />
                {t('saveAsRecipe')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="min-h-10"
                nativeButton={false}
                render={<Link href={colorWheelRoute(mix.data.hexCode)} />}
                data-testid="mix-result-open-wheel"
              >
                <ApertureIcon data-icon="inline-start" aria-hidden />
                {tw('openInWheel')}
              </Button>
            </div>
          </div>

          {mix.isError && <LoadError onRetry={() => mix.refetch()} />}

          <div className="flex flex-col gap-2" data-testid="mix-closest-section">
            <h2 className="text-sm font-medium">{t('closestHeading')}</h2>
            <MatchResults matches={mix.data.closest} pending={false} />
          </div>
        </div>
      )}
    </div>
  );
}

/** Pick a target color by hex code or from a catalog paint, then find mixes from paints you own. */
function ReachColorPanel({ initialHex }: { initialHex: string | null }) {
  const t = useTranslations('mix');
  const locale = useLocale();
  const [hexInput, setHexInput] = useState(initialHex ?? '');
  const [pickedLabel, setPickedLabel] = useState<string | null>(null);
  const [noColorError, setNoColorError] = useState(false);

  const normalizedHex = normalizeHex(hexInput);
  const targetRgb = parseHex(hexInput);
  const pickerValue = normalizedHex ? normalizedHex.toLowerCase() : DEFAULT_TARGET_PICKER_HEX;
  const hasInvalidText = hexInput.trim() !== '' && normalizedHex === null;

  const handleHexChange = (value: string) => {
    setHexInput(value);
    setPickedLabel(null);
    setNoColorError(false);
  };

  const pickPaint = (paint: PaintRowData) => {
    if (!paint.hexCode) {
      setNoColorError(true);
      return;
    }
    setNoColorError(false);
    setHexInput(paint.hexCode.toUpperCase());
    setPickedLabel(paintName(paint, locale));
  };

  return (
    <div className="flex flex-col gap-4" data-testid="mix-reach-panel">
      <p className="text-sm text-muted-foreground">{t('reachHint')}</p>

      <div className="flex flex-col gap-2">
        <label htmlFor="mix-target-hex" className="text-sm font-medium">
          {t('targetHexLabel')}
        </label>
        <div className="flex items-center gap-2">
          <input
            type="color"
            aria-label={t('pickTargetColor')}
            className="h-9 w-11 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-0.5"
            value={pickerValue}
            onChange={(event) => handleHexChange(event.target.value.toUpperCase())}
            data-testid="mix-target-picker"
          />
          <Input
            id="mix-target-hex"
            placeholder="#RRGGBB"
            maxLength={7}
            value={hexInput}
            onChange={(event) => handleHexChange(event.target.value)}
            aria-invalid={hasInvalidText}
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            data-testid="mix-target-hex"
          />
        </div>
        {hasInvalidText && (
          <p className="text-sm text-destructive" role="alert" data-testid="mix-target-hex-error">
            {t('hexInvalid')}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">{t('orPickPaint')}</span>
        <PaintPicker onPick={pickPaint} />
        {noColorError && (
          <p className="text-sm text-destructive" role="alert" data-testid="mix-reach-no-color">
            {t('noColorPaint')}
          </p>
        )}
      </div>

      {normalizedHex && targetRgb ? (
        <div className="flex flex-col gap-1" data-testid="mix-reach-target">
          <div className="flex items-center gap-3 rounded-lg border px-3 py-2.5">
            <Swatch hex={normalizedHex} label={normalizedHex} />
            <div className="min-w-0 flex-1">
              <span className="block font-mono text-sm font-medium tabular-nums" data-testid="mix-reach-target-hex">
                {normalizedHex}
              </span>
              {pickedLabel && (
                <span className="block truncate text-xs text-muted-foreground">{pickedLabel}</span>
              )}
            </div>
          </div>
          <MixSuggestionsSection key={normalizedHex} color={targetRgb} />
        </div>
      ) : (
        <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground" data-testid="mix-reach-empty">
          {t('reachEmpty')}
        </p>
      )}
    </div>
  );
}

/** Mix paints: combine 2 to 6 paints to preview their color, or reach a target color with paints you own. */
export function MixView() {
  const t = useTranslations('mix');
  const searchParams = useSearchParams();
  const initialHex = normalizeHex(searchParams?.get(MIX_HEX_PARAM) ?? null);
  const [mode, setMode] = useState<MixMode>(initialHex ? 'reach' : 'combine');

  return (
    <section className="mx-auto flex max-w-2xl flex-col gap-4" data-testid="mix-view">
      <RecipesSwitch active="mix" />

      <h1 className="font-heading text-lg font-semibold">{t('title')}</h1>

      <ToggleGroup
        aria-label={t('modeLabel')}
        variant="outline"
        className="flex-wrap"
        value={[mode]}
        onValueChange={(value) => {
          const next = value[0] as MixMode | undefined;
          if (next) setMode(next);
        }}
      >
        <ToggleGroupItem value="combine" data-testid="mix-mode-combine">
          {t('combineMode')}
        </ToggleGroupItem>
        <ToggleGroupItem value="reach" data-testid="mix-mode-reach">
          {t('reachMode')}
        </ToggleGroupItem>
      </ToggleGroup>

      {mode === 'combine' ? <CombinePaintsPanel /> : <ReachColorPanel initialHex={initialHex} />}
    </section>
  );
}
