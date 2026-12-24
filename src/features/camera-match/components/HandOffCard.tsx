'use client';

import { CameraIcon } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { matchModeRoute, ROUTES } from '@/config/routes';
import { Link } from '@/i18n/navigation';
import { DEFAULT_MATCH_MODE, type MatchMode } from '../constants';
import { handOffUrl } from '../lib/handOffUrl';

/** Desktop: no capture UI. The QR code opens this same screen, in this language, on the person's phone (see handOffUrl for the address). */
export function HandOffCard({ mode = DEFAULT_MATCH_MODE }: { mode?: MatchMode }) {
  const t = useTranslations('match');
  const locale = useLocale();
  const route = mode === DEFAULT_MATCH_MODE ? ROUTES.match : matchModeRoute(mode);
  const url = handOffUrl({ origin: window.location.origin, appUrl: process.env.NEXT_PUBLIC_APP_URL, locale, route });
  return (
    <Card className="mx-auto mt-8 w-full max-w-md" data-testid="match-handoff">
      <CardContent className="flex flex-col items-center gap-4 text-center">
        <CameraIcon className="size-14 text-muted-foreground" aria-hidden />
        <h1 className="font-heading text-xl font-semibold">{t('handoffTitle')}</h1>
        <p className="text-sm text-muted-foreground">{t('handoffText')}</p>
        <QRCodeSVG value={url} size={176} role="img" aria-label={t('qrLabel', { url })} data-testid="match-qr" />
        <Button variant="outline" nativeButton={false} render={<Link href={ROUTES.explore} />}>
          {t('browse')}
        </Button>
      </CardContent>
    </Card>
  );
}
