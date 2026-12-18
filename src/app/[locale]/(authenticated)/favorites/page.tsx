import { setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';
import { PaintCollectionView } from '@/features/paints/components/PaintCollectionView';

// favorites. See docs/mvp-mockup-spec.md.
export default async function Page({ params }: PageProps<'/[locale]/favorites'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <Suspense>
      <PaintCollectionView kind="favorites" />
    </Suspense>
  );
}
