import { setRequestLocale } from 'next-intl/server';
import { ShoppingListView } from '@/features/shopping-list/components/ShoppingListView';

// shopping-list: authenticated list of paints to buy. See docs/mvp-mockup-spec.md.
export default async function Page({ params }: PageProps<'/[locale]/shopping-list'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ShoppingListView />;
}
