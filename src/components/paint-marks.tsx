'use client';

import { HeartIcon, PackageCheckIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';

/** Small owned badge and favorite heart shown on paint matches when known. Null or undefined renders nothing. */
export function PaintMarks({ inExistences, isFavorite }: { inExistences?: boolean | null; isFavorite?: boolean | null }) {
  const t = useTranslations('paints');
  if (inExistences !== true && isFavorite !== true) return null;

  return (
    <span className="inline-flex shrink-0 items-center gap-1.5" data-testid="paint-marks">
      {inExistences === true && (
        <Badge variant="secondary" data-testid="owned-mark">
          <PackageCheckIcon className="text-blue-600 dark:text-blue-400" aria-hidden />
          {t('inExistencesBadge')}
        </Badge>
      )}
      {isFavorite === true && (
        <span aria-label={t('favoriteMark')} title={t('favoriteMark')} data-testid="favorite-mark">
          <HeartIcon className="size-4 fill-current text-pink-600 dark:text-pink-400" aria-hidden />
        </span>
      )}
    </span>
  );
}
