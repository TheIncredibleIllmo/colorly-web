import { setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';
import { MixView } from '@/features/mix/components/MixView';

// Mix paints: combine 2 to 6 paints or reach a target color with owned paints.
export default async function MixPage({ params }: PageProps<'/[locale]/recipes/mix'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <Suspense>
      <MixView />
    </Suspense>
  );
}
