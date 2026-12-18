import { Suspense } from 'react';
import { BrandCategoriesView } from '@/features/paints/components/BrandCategoriesView';

// Level 2: a brand's categories. The slug is read on the client, so the page shell stays static.
export default function BrandPage() {
  return (
    <Suspense>
      <BrandCategoriesView />
    </Suspense>
  );
}
