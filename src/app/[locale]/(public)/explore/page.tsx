import { setRequestLocale } from 'next-intl/server';
import { BrandsView } from '@/features/paints/components/BrandsView';

// Level 1: brands. See docs/workflows/explore.md.
export default async function ExplorePage({ params }: PageProps<'/[locale]/explore'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <BrandsView />;
}
