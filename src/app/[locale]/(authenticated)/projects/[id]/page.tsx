import { setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';
import { ProjectDetailView } from '@/features/projects/components/ProjectDetailView';

async function Project({ params }: { params: PageProps<'/[locale]/projects/[id]'>['params'] }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return <ProjectDetailView projectId={Number(id)} />;
}

// The id is only known at request time, so reading it waits behind Suspense (Cache Components).
export default function Page({ params }: PageProps<'/[locale]/projects/[id]'>) {
  return (
    <Suspense>
      <Project params={params} />
    </Suspense>
  );
}
