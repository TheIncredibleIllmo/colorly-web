'use client';

import { PlusIcon, Trash2Icon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { paintName } from '@/features/paints/lib/display';
import { MAX_PHOTO_COLORS, MAX_PROJECT_STEPS, PROJECT_STAGES, type ProjectStage } from '../constants';
import type { Project, ProjectPhoto } from '../types';

/**
 * Numbered list of colors kept on a photo: split photo/paint swatch, paint name or "No paint yet",
 * "Add to steps" stage menu (when the color has a live paint and steps are below the limit), and remove.
 */
export function PhotoSavedColorsList({
  project,
  photo,
  selectedColorIndex,
  onSelectColor,
  onRemoveColor,
  onAddToSteps,
  addingStep,
}: {
  project: Project;
  photo: ProjectPhoto;
  selectedColorIndex: number | null;
  onSelectColor: (index: number) => void;
  onRemoveColor: (index: number) => void;
  onAddToSteps: (stage: ProjectStage, paintId: number) => void;
  addingStep: boolean;
}) {
  const t = useTranslations('projects.photos');
  const tp = useTranslations('projects');
  const locale = useLocale();
  const canAddStep = project.steps.length < MAX_PROJECT_STEPS;

  return (
    <section className="flex flex-col gap-3 border-t pt-4" data-testid="photo-saved-colors">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-heading text-sm font-semibold">{t('colorsInPhoto')}</h3>
        <span className="text-xs text-muted-foreground tabular-nums">
          {t('count', { count: photo.colors.length, max: MAX_PHOTO_COLORS })}
        </span>
      </div>

      {photo.colors.length === 0 ? (
        <p className="text-sm text-muted-foreground" data-testid="photo-saved-colors-empty">
          {t('noSavedColors')}
        </p>
      ) : (
        <ol className="flex flex-col gap-2">
          {photo.colors.map((color, index) => {
            const selected = selectedColorIndex === index;
            const livePaint = color.paint?.name != null ? color.paint : null;
            const paintLabel = livePaint
              ? paintName({ name: livePaint.name!, nameEs: livePaint.nameEs ?? null }, locale)
              : color.paint
                ? tp('noLongerAvailable')
                : t('noPaintYet');
            const subtitle = [color.hexCode, livePaint?.brand].filter(Boolean).join(' · ');

            return (
              <li
                key={`${index}-${color.x}-${color.y}`}
                className={`flex flex-col gap-2 rounded-xl border p-2 ${selected ? 'border-primary bg-muted/40' : ''}`}
                data-testid="photo-color-row"
                data-selected={selected ? 'true' : 'false'}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectColor(index)}
                    aria-pressed={selected}
                    aria-label={t('selectColor', { number: index + 1, hex: color.hexCode, paint: paintLabel })}
                    className="flex min-h-10 min-w-0 flex-1 items-center gap-2.5 rounded-lg text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                    data-testid="photo-color-select"
                  >
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold tabular-nums">
                      {index + 1}
                    </span>
                    <span
                      className="flex size-10 shrink-0 overflow-hidden rounded-lg border"
                      aria-hidden="true"
                      data-testid="photo-color-split-swatch"
                    >
                      <span className="flex-1" style={{ backgroundColor: color.hexCode }} />
                      <span
                        className={`flex-1 ${livePaint?.hexCode ? '' : 'swatch-clear'}`}
                        style={livePaint?.hexCode ? { backgroundColor: livePaint.hexCode } : undefined}
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{paintLabel}</span>
                      <span className="block truncate font-mono text-xs text-muted-foreground">{subtitle}</span>
                    </span>
                  </button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-10 shrink-0 text-muted-foreground hover:text-destructive"
                    aria-label={t('removeColor', { number: index + 1 })}
                    onClick={() => onRemoveColor(index)}
                    data-testid="photo-color-remove"
                  >
                    <Trash2Icon aria-hidden />
                  </Button>
                </div>

                {livePaint && canAddStep && (
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          type="button"
                          variant="outline"
                          className="min-h-10 w-full"
                          disabled={addingStep}
                          data-testid="photo-color-add-to-steps"
                        />
                      }
                    >
                      <PlusIcon data-icon="inline-start" aria-hidden />
                      {t('addToSteps')}
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start">
                      <DropdownMenuGroup>
                        <DropdownMenuLabel>{t('chooseStage')}</DropdownMenuLabel>
                        {PROJECT_STAGES.map((stage) => (
                          <DropdownMenuItem
                            key={stage}
                            className="min-h-10"
                            onClick={() => onAddToSteps(stage, livePaint.paintId)}
                            data-testid={`add-step-stage-${stage}`}
                          >
                            {tp(`stages.${stage}`)}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
