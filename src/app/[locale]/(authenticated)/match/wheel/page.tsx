import { setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';
import { ColorWheelView } from '@/features/color-wheel/components/ColorWheelView';

// Color wheel: build a paint palette around a base color on the painter's wheel.
export default async function ColorWheelPage({ params }: PageProps<'/[locale]/match/wheel'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <Suspense>
      <ColorWheelView />
    </Suspense>
  );
}
