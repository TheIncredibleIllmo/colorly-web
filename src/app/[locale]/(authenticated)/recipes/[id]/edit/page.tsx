import { setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';
import { EditRecipeView } from '@/features/recipes/components/EditRecipeView';

// recipes. See docs/mvp-mockup-spec.md.
async function Recipe({ params }: { params: PageProps<'/[locale]/recipes/[id]/edit'>['params'] }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return <EditRecipeView recipeId={Number(id)} />;
}

// The id is only known at request time, so reading it waits behind Suspense (Cache Components).
export default function Page({ params }: PageProps<'/[locale]/recipes/[id]/edit'>) {
  return (
    <Suspense>
      <Recipe params={params} />
    </Suspense>
  );
}
