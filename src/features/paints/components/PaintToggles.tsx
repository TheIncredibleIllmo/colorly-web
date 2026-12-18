'use client';

import { HeartIcon, PackageCheckIcon, PackageIcon } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { Toggle } from '@/components/ui/toggle';
import { usePaintToggles } from '../api/usePaintToggles';

/** The heart and the box. Not shown to a visitor who is not signed in: nothing asks them to sign in until they open a personal screen. */
export function PaintToggles({ paintId, isFavorite, inExistences }: { paintId: number; isFavorite: boolean; inExistences: boolean }) {
  const t = useTranslations('paints');
  const { status } = useSession();
  const { favorite, existence } = usePaintToggles();
  if (status !== 'authenticated') return null;

  return (
    <>
      <Toggle
        aria-label={isFavorite ? t('removeFavorite') : t('addFavorite')}
        pressed={isFavorite}
        onPressedChange={(value) => favorite.mutate({ paintId, value })}
        data-testid="favorite-toggle"
      >
        <HeartIcon className={isFavorite ? 'fill-current' : undefined} aria-hidden />
      </Toggle>
      <Toggle
        aria-label={inExistences ? t('removeExistence') : t('addExistence')}
        pressed={inExistences}
        onPressedChange={(value) => existence.mutate({ paintId, value })}
        data-testid="existence-toggle"
      >
        {inExistences ? <PackageCheckIcon aria-hidden /> : <PackageIcon aria-hidden />}
      </Toggle>
    </>
  );
}
