import { setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';
import { PaintCollectionView } from '@/features/paints/components/PaintCollectionView';

// existences. See docs/mvp-mockup-spec.md.
export default async function Page({ params }: PageProps<'/[locale]/existences'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <Suspense>
      <PaintCollectionView kind="existences" />
    </Suspense>
  );
}
