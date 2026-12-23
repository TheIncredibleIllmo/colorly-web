import { setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';
import { ProjectsView } from '@/features/projects/components/ProjectsView';

export default async function Page({ params }: PageProps<'/[locale]/projects'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <Suspense>
      <ProjectsView />
    </Suspense>
  );
}
