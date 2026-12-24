'use client';

import { PipetteIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { normalizeHex } from '@/features/camera-match/lib/hexCode';
import type { PaintRowData } from '@/features/paints/types';
import { PaintPicker } from '@/features/recipes/components/PaintPicker';
import { HEX_INPUT_MAX_LENGTH } from '../constants';

interface BaseColorCardProps {
  hex: string;
  paintNameLabel: string | null;
  onApplyHex: (hex: string) => void;
  onPickerChange: (hex: string) => void;
  onPickerCommit: (hex: string) => void;
  onPickPaint: (paint: PaintRowData) => void;
}

/** Shows the active base color with its hex (and source paint name), plus hex input, native picker and paint chooser. */
export function BaseColorCard({
  hex,
  paintNameLabel,
  onApplyHex,
  onPickerChange,
  onPickerCommit,
  onPickPaint,
}: BaseColorCardProps) {
  const t = useTranslations('wheel');
  const [draft, setDraft] = useState(hex);
  const [seenHex, setSeenHex] = useState(hex);
  const [hexError, setHexError] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [noColorError, setNoColorError] = useState(false);

  // Keep the text box synced whenever the wheel, slider, native picker or paint chooser changes the base color.
  if (hex !== seenHex) {
    setSeenHex(hex);
    setDraft(hex);
    setHexError(false);
  }

  const commitDraft = () => {
    const normalized = normalizeHex(draft);
    if (!normalized) {
      setHexError(true);
      return;
    }
    setHexError(false);
    setDraft(normalized);
    if (normalized !== hex) onApplyHex(normalized);
  };

  const handlePickPaint = (paint: PaintRowData) => {
    if (!paint.hexCode) {
      setNoColorError(true);
      return;
    }
    setNoColorError(false);
    setPickerOpen(false);
    onPickPaint(paint);
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border p-3.5" data-testid="wheel-base-card">
      <div className="flex items-center gap-3">
        <span
          className="size-16 shrink-0 rounded-xl border"
          style={{ backgroundColor: hex }}
          role="img"
          aria-label={`${t('baseColor')} ${hex}`}
          data-testid="wheel-base-swatch"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-xs font-medium text-muted-foreground">{t('baseColor')}</span>
          <span className="font-mono text-lg font-semibold tabular-nums" data-testid="wheel-base-hex">
            {hex}
          </span>
          {paintNameLabel && (
            <span className="truncate text-sm text-muted-foreground" data-testid="wheel-base-paint-name">
              {paintNameLabel}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="color"
          aria-label={t('pickColor')}
          value={hex.toLowerCase()}
          onChange={(event) => onPickerChange(event.target.value.toUpperCase())}
          onBlur={(event) => onPickerCommit(event.target.value.toUpperCase())}
          className="h-10 w-11 shrink-0 cursor-pointer rounded-lg border border-input bg-transparent p-0.5 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          data-testid="wheel-color-picker"
        />
        <Input
          aria-label={t('hexLabel')}
          placeholder={t('hexPlaceholder')}
          maxLength={HEX_INPUT_MAX_LENGTH}
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            if (hexError) setHexError(false);
          }}
          onBlur={commitDraft}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              commitDraft();
            }
          }}
          aria-invalid={hexError}
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          className="h-10 min-w-28 flex-1 font-mono uppercase"
          data-testid="wheel-hex-input"
        />
        <Button
          type="button"
          variant="outline"
          className="min-h-10 shrink-0 grow sm:grow-0"
          onClick={() => {
            setNoColorError(false);
            setPickerOpen(true);
          }}
          data-testid="wheel-choose-paint"
        >
          <PipetteIcon data-icon="inline-start" aria-hidden />
          {t('choosePaint')}
        </Button>
      </div>

      {hexError && (
        <p className="text-sm text-destructive" role="alert" data-testid="wheel-hex-error">
          {t('hexInvalid')}
        </p>
      )}

      <Dialog
        open={pickerOpen}
        onOpenChange={(open) => {
          setPickerOpen(open);
          if (!open) setNoColorError(false);
        }}
      >
        <DialogContent className="max-h-[min(85dvh,calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-2rem))] overflow-y-auto sm:max-w-md" data-testid="wheel-paint-picker-dialog">
          <DialogHeader>
            <DialogTitle>{t('choosePaintTitle')}</DialogTitle>
          </DialogHeader>
          <PaintPicker onPick={handlePickPaint} />
          {noColorError && (
            <p className="text-sm text-destructive" role="alert" data-testid="wheel-picker-no-color">
              {t('noColorPaint')}
            </p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
