'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { MatchSwitch } from '@/components/match-switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { WHEEL_HEX_PARAM } from '@/config/routes';
import { useMatchColors } from '@/features/camera-match/api/useMatchColors';
import { normalizeHex } from '@/features/camera-match/lib/hexCode';
import { useDebouncedValue } from '@/features/paints/hooks/useDebouncedValue';
import { paintName } from '@/features/paints/lib/display';
import type { PaintRowData } from '@/features/paints/types';
import { useRouter } from '@/i18n/navigation';
import {
  BRIGHTNESS_MAX,
  BRIGHTNESS_MIN,
  DEFAULT_WHEEL_HEX,
  HARMONY_PARAM,
  MATCH_DEBOUNCE_MS,
  MATCHES_PER_COLOR,
} from '../constants';
import { HARMONY_TYPES, harmonyColors, type HarmonyType } from '../lib/harmonies';
import { type WheelColor, wheelHex, wheelOfHex } from '../lib/painterWheel';
import { colorWheelUrl, parseHarmonyParam } from '../lib/wheelGeometry';
import { BaseColorCard } from './BaseColorCard';
import { ColorWheelCanvas } from './ColorWheelCanvas';
import { HarmonyIcon } from './HarmonyIcon';
import { PaletteSection } from './PaletteSection';

/**
 * Color wheel: pick a base color on the painter's wheel, choose a harmony, inspect the resulting palette and its
 * closest catalog paints, and turn the chosen paints into a new painting project.
 */
export function ColorWheelView() {
  const t = useTranslations('wheel');
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawHexParam = searchParams?.get(WHEEL_HEX_PARAM) ?? null;
  const rawHarmonyParam = searchParams?.get(HARMONY_PARAM) ?? null;
  const urlKey = `${rawHexParam ?? ''}|${rawHarmonyParam ?? ''}`;

  const [color, setColor] = useState<WheelColor>(
    () => wheelOfHex(normalizeHex(rawHexParam) ?? DEFAULT_WHEEL_HEX)!,
  );
  const [harmony, setHarmony] = useState<HarmonyType>(() => parseHarmonyParam(rawHarmonyParam));
  const [pickedPaintName, setPickedPaintName] = useState<string | null>(null);
  const [ownedOnly, setOwnedOnly] = useState(false);
  const [seenUrlKey, setSeenUrlKey] = useState(urlKey);
  const [lastCommittedUrl, setLastCommittedUrl] = useState<string>(() =>
    colorWheelUrl(normalizeHex(rawHexParam) ?? DEFAULT_WHEEL_HEX, parseHarmonyParam(rawHarmonyParam)),
  );

  // Sync when the browser's Back/Forward buttons change the URL, without clobbering our own replace.
  if (urlKey !== seenUrlKey) {
    setSeenUrlKey(urlKey);
    const nextHex = normalizeHex(rawHexParam) ?? DEFAULT_WHEEL_HEX;
    const nextHarmony = parseHarmonyParam(rawHarmonyParam);
    const incomingUrl = colorWheelUrl(nextHex, nextHarmony);
    if (incomingUrl !== lastCommittedUrl) {
      setLastCommittedUrl(incomingUrl);
      setColor(wheelOfHex(nextHex)!);
      setHarmony(nextHarmony);
      setPickedPaintName(null);
    }
  }

  const palette = useMemo(() => harmonyColors(color, harmony), [color, harmony]);
  const baseHex = palette[0].hex;
  const paletteKey = palette.map((entry) => entry.hex).join(',');
  const debouncedPaletteKey = useDebouncedValue(paletteKey, MATCH_DEBOUNCE_MS);
  const debouncedColors = useMemo(
    () => (debouncedPaletteKey ? debouncedPaletteKey.split(',') : []),
    [debouncedPaletteKey],
  );
  const matchesQuery = useMatchColors(debouncedColors, { ownedOnly, take: MATCHES_PER_COLOR });

  const commitUrl = (nextHex: string, nextHarmony: HarmonyType) => {
    const target = colorWheelUrl(nextHex, nextHarmony);
    if (target === lastCommittedUrl) return;
    setLastCommittedUrl(target);
    router.replace(target, { scroll: false });
  };

  const applyColor = (next: WheelColor, clearPaintName = true) => {
    setColor(next);
    if (clearPaintName) setPickedPaintName(null);
  };

  const handleApplyHex = (hex: string) => {
    const next = wheelOfHex(hex);
    if (!next) return;
    applyColor(next);
    commitUrl(wheelHex(next), harmony);
  };

  const handlePickerChange = (hex: string) => {
    const next = wheelOfHex(hex);
    if (next) applyColor(next);
  };

  const handlePickerCommit = (hex: string) => {
    const next = wheelOfHex(hex);
    if (!next) return;
    applyColor(next);
    commitUrl(wheelHex(next), harmony);
  };

  const handlePickPaint = (paint: PaintRowData) => {
    if (!paint.hexCode) return;
    const next = wheelOfHex(paint.hexCode);
    if (!next) return;
    setColor(next);
    setPickedPaintName(paintName(paint, locale));
    commitUrl(wheelHex(next), harmony);
  };

  const handleHarmonyChange = (value: string[]) => {
    const next = value[0] as HarmonyType | undefined;
    if (!next) return;
    setHarmony(next);
    commitUrl(baseHex, next);
  };

  const brightnessPercent = Math.round(color.value * BRIGHTNESS_MAX);

  return (
    <section className="flex flex-col gap-5" data-testid="color-wheel-view">
      <div className="flex flex-col gap-4">
        <MatchSwitch active="wheel" />
        <h1 className="font-heading text-lg font-semibold">{t('title')}</h1>
      </div>

      {/* Stacked on phones; on desktop the color and the wheel stay on the left, and the harmony is next to its palette. */}
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:items-start lg:gap-8">
        <div className="flex flex-col gap-5 lg:sticky lg:top-[calc(var(--header-height)+env(safe-area-inset-top)+1rem)] lg:max-h-[calc(100dvh-var(--header-height)-env(safe-area-inset-top)-env(safe-area-inset-bottom)-2rem)] lg:overflow-y-auto lg:pr-1">
          <BaseColorCard
            hex={baseHex}
            paintNameLabel={pickedPaintName}
            onApplyHex={handleApplyHex}
            onPickerChange={handlePickerChange}
            onPickerCommit={handlePickerCommit}
            onPickPaint={handlePickPaint}
          />

          <ColorWheelCanvas
            color={color}
            palette={palette}
            onChange={(next) => applyColor(next)}
            onCommit={(next) => commitUrl(wheelHex(next), harmony)}
          />

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="wheel-brightness" className="font-medium">
                {t('brightness')}
              </label>
              <span className="font-mono text-xs text-muted-foreground tabular-nums" data-testid="wheel-brightness-value">
                {t('brightnessValue', { percent: brightnessPercent })}
              </span>
            </div>
            <input
              id="wheel-brightness"
              type="range"
              min={BRIGHTNESS_MIN}
              max={BRIGHTNESS_MAX}
              step={1}
              value={brightnessPercent}
              onChange={(event) => {
                const nextValue = Number(event.target.value) / BRIGHTNESS_MAX;
                applyColor({ ...color, value: nextValue });
              }}
              onPointerUp={() => commitUrl(baseHex, harmony)}
              onKeyUp={() => commitUrl(baseHex, harmony)}
              onBlur={() => commitUrl(baseHex, harmony)}
              className="h-10 w-full cursor-pointer rounded-md accent-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              data-testid="wheel-brightness-slider"
            />
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">{t('harmonyLabel')}</span>
            <ToggleGroup
              aria-label={t('harmonyLabel')}
              variant="outline"
              className="w-full flex-wrap"
              value={[harmony]}
              onValueChange={handleHarmonyChange}
              data-testid="wheel-harmony-group"
            >
              {HARMONY_TYPES.map((type) => (
                <ToggleGroupItem
                  key={type}
                  value={type}
                  className="min-h-10 gap-1.5 px-3"
                  data-testid={`wheel-harmony-${type}`}
                >
                  <HarmonyIcon type={type} />
                  <span>{t(`harmonies.${type}.name`)}</span>
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <p className="text-sm text-muted-foreground" data-testid="wheel-harmony-hint">
              {t(`harmonies.${harmony}.description`)}
            </p>
          </div>

          <PaletteSection
            palette={palette}
            matchesData={matchesQuery.data}
            isPending={matchesQuery.isPending}
            isPlaceholderData={matchesQuery.isPlaceholderData}
            isError={matchesQuery.isError}
            error={matchesQuery.error}
            ownedOnly={ownedOnly}
            onOwnedOnlyChange={setOwnedOnly}
            onRetry={() => matchesQuery.refetch()}
          />
        </div>
      </div>
    </section>
  );
}
