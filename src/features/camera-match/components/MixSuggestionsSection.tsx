'use client';

import { isAxiosError } from 'axios';
import { FlaskConicalIcon, LoaderCircleIcon, PaletteIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { recipeNewWithMixRoute, ROUTES } from '@/config/routes';
import { Swatch } from '@/features/paints/components/Swatch';
import { paintName } from '@/features/paints/lib/display';
import { Link } from '@/i18n/navigation';
import { useSuggestMixes } from '../api/useSuggestMixes';
import type { Rgb } from '../lib/extractColor';
import { hexOf } from '../lib/hexCode';

/** Signed-in mix suggestions under MatchResults: calls POST /paints/suggest-mixes only on button press. */
export function MixSuggestionsSection({ color }: { color: Rgb }) {
  const t = useTranslations('match');
  const locale = useLocale();
  const suggest = useSuggestMixes();
  const targetHex = hexOf(color);
  const rateLimited = suggest.isError && isAxiosError(suggest.error) && suggest.error.response?.status === 429;

  return (
    <section className="mt-4 flex flex-col gap-3 rounded-lg border p-3" data-testid="mix-suggestions">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-sm font-medium">{t('mixTitle')}</h2>
          <p className="text-xs text-muted-foreground" data-testid="mix-estimate-note">{t('mixEstimateNote')}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={suggest.isPending}
          onClick={() => suggest.mutate(color)}
          data-testid="suggest-mixes-button"
        >
          {suggest.isPending ? (
            <LoaderCircleIcon data-icon="inline-start" className="animate-spin" aria-hidden />
          ) : (
            <PaletteIcon data-icon="inline-start" aria-hidden />
          )}
          {t('mixButton')}
        </Button>
      </div>

      {suggest.isError && (
        <p className="text-sm text-destructive" role="alert" data-testid="mix-error">
          {rateLimited ? t('mixRateLimit') : t('mixError')}
        </p>
      )}

      {suggest.data && suggest.data.mixes.length > 0 && (
        <ul className="flex flex-col gap-2" data-testid="mix-list">
          {suggest.data.mixes.map((mix, index) => {
            const [first, second] = mix.paints;
            if (!first || !second) return null;
            const firstLabel = t('mixPart', { parts: first.parts, name: paintName(first, locale) });
            const secondLabel = t('mixPart', { parts: second.parts, name: paintName(second, locale) });
            return (
              <li
                key={`${first.paintId}-${second.paintId}-${index}`}
                className="flex flex-col gap-2 rounded-md border p-2.5 sm:flex-row sm:items-center sm:justify-between"
                data-testid="suggested-mix"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex items-center gap-2">
                    <Swatch hex={first.hexCode} size="1.5rem" />
                    <Swatch hex={second.hexCode} size="1.5rem" />
                    <span className="min-w-0 flex-1 text-sm font-medium">
                      {t('mixFormula', { first: firstLabel, second: secondLabel })}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Swatch hex={mix.resultHex} size="1.125rem" label={mix.resultHex} />
                      {t('mixResult')}
                    </span>
                    <span aria-hidden>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Swatch hex={targetHex} size="1.125rem" label={targetHex} />
                      {t('mixTarget')}
                    </span>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="self-start sm:self-center"
                  nativeButton={false}
                  render={<Link href={recipeNewWithMixRoute(mix.paints)} />}
                  data-testid="mix-save-recipe"
                >
                  <FlaskConicalIcon data-icon="inline-start" aria-hidden />
                  {t('saveAsRecipe')}
                </Button>
              </li>
            );
          })}
        </ul>
      )}

      {suggest.data && suggest.data.mixes.length === 0 && suggest.data.single !== null && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground" data-testid="mix-single-closest">
          <Swatch hex={suggest.data.single.hexCode} size="1.5rem" />
          <span>{t('mixSingleClosest', { name: suggest.data.single.name, brand: suggest.data.single.brand })}</span>
        </div>
      )}

      {suggest.data && suggest.data.mixes.length === 0 && suggest.data.single === null && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground" data-testid="mix-no-owned">
          <span>{t('mixNoOwnedColors')}</span>
          <Link
            href={ROUTES.existences}
            className="font-medium text-primary underline-offset-4 hover:underline"
            data-testid="mix-existences-link"
          >
            {t('mixGoToExistences')}
          </Link>
        </div>
      )}
    </section>
  );
}
