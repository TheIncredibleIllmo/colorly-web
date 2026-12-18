import { setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';
import { RecipesView } from '@/features/recipes/components/RecipesView';

// recipes. See docs/mvp-mockup-spec.md.
export default async function Page({ params }: PageProps<'/[locale]/recipes'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <Suspense>
      <RecipesView />
    </Suspense>
  );
}
