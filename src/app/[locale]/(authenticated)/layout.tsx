import { setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';
import { AuthGate } from '@/features/auth/components/AuthGate';

// Everything here needs a signed-in person. Reading the session makes the page dynamic, hence the Suspense boundary
// (docs/nextjs-framework.md: the shell stays static).
export default async function AuthenticatedLayout({ children, params }: LayoutProps<'/[locale]'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <Suspense>
      <AuthGate locale={locale}>{children}</AuthGate>
    </Suspense>
  );
}
