import { setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';
import { RecipeDetailView } from '@/features/recipes/components/RecipeDetailView';

// recipes. See docs/mvp-mockup-spec.md.
async function Recipe({ params }: { params: PageProps<'/[locale]/recipes/[id]'>['params'] }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return <RecipeDetailView recipeId={Number(id)} />;
}

// The id is only known at request time, so reading it waits behind Suspense (Cache Components).
export default function Page({ params }: PageProps<'/[locale]/recipes/[id]'>) {
  return (
    <Suspense>
      <Recipe params={params} />
    </Suspense>
  );
}
