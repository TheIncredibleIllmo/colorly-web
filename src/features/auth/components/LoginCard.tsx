'use client';

import { signIn } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ROUTES } from '@/config/routes';
import { Link } from '@/i18n/navigation';
import { ENTRA_PROVIDER_ID } from '../constants';

/** The app's own /login page: one Continue button that starts the Entra sign-in. See docs/mvp-mockup-spec.md, screen 15. */
export function LoginCard() {
  const t = useTranslations();
  const callbackUrl = useSearchParams().get('callbackUrl') ?? ROUTES.explore;
  return (
    <Card className="mx-auto mt-16 w-full max-w-sm">
      <CardContent className="flex flex-col items-center gap-4 text-center">
        <h1 className="font-heading text-3xl font-semibold">{t('common.appName')}</h1>
        <p className="text-sm">{t('auth.tagline')}</p>
        <Button className="w-full" data-testid="continue-button" onClick={() => signIn(ENTRA_PROVIDER_ID, { redirectTo: callbackUrl })}>
          {t('auth.continue')}
        </Button>
        <p className="text-xs text-muted-foreground">{t('auth.newHere')}</p>
        <Button variant="link" nativeButton={false} render={<Link href={ROUTES.explore} />}>
          {t('auth.explore')}
        </Button>
      </CardContent>
    </Card>
  );
}
