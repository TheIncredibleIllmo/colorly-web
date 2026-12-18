import { setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';
import { LoginCard } from '@/features/auth/components/LoginCard';

// The app's own sign-in page. See docs/mvp-mockup-spec.md, screen 15.
export default async function LoginPage({ params }: PageProps<'/[locale]/login'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <Suspense>
      <LoginCard />
    </Suspense>
  );
}
