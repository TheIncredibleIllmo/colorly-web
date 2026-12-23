import { setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';
import { EditProjectView } from '@/features/projects/components/EditProjectView';

async function Project({ params }: { params: PageProps<'/[locale]/projects/[id]/edit'>['params'] }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return <EditProjectView projectId={Number(id)} />;
}

// The id is only known at request time, so reading it waits behind Suspense (Cache Components).
export default function Page({ params }: PageProps<'/[locale]/projects/[id]/edit'>) {
  return (
    <Suspense>
      <Project params={params} />
    </Suspense>
  );
}
