import { setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';
import { ProjectFormView } from '@/features/projects/components/ProjectFormView';

export default async function Page({ params }: PageProps<'/[locale]/projects/new'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <Suspense>
      <ProjectFormView />
    </Suspense>
  );
}
