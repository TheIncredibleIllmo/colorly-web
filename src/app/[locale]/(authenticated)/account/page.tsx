import { setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';
import { AccountView } from '@/features/account/components/AccountView';

// account settings. See docs/mvp-mockup-spec.md, screen 7.
export default async function Page({ params }: PageProps<'/[locale]/account'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <Suspense>
      <AccountView />
    </Suspense>
  );
}
