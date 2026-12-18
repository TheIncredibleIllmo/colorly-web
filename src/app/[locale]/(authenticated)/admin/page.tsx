import { setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';
import { AuthGate } from '@/features/auth/components/AuthGate';
import { AdminView } from '@/features/admin/components/AdminView';

// admin. See docs/mvp-mockup-spec.md, screen 8. Admin only: a Painter is sent back to Explore.
export default async function Page({ params }: PageProps<'/[locale]/admin'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <Suspense>
      <AuthGate locale={locale} adminOnly>
        <AdminView />
      </AuthGate>
    </Suspense>
  );
}
