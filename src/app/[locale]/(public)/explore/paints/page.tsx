import { Suspense } from 'react';
import { PaintListView } from '@/features/paints/components/PaintListView';

// Level 3: the paint list. Its filters live in the query string, so a filtered list can be shared.
export default function PaintsPage() {
  return (
    <Suspense>
      <PaintListView />
    </Suspense>
  );
}
