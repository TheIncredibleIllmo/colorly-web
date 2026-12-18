import { setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';
import { RecipeFormView } from '@/features/recipes/components/RecipeFormView';

// recipes. See docs/mvp-mockup-spec.md.
export default async function Page({ params }: PageProps<'/[locale]/recipes/new'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <Suspense>
      <RecipeFormView />
    </Suspense>
  );
}
