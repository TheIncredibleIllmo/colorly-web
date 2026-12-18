import { redirect } from '@/i18n/navigation';

// Explore is the landing page. See docs/frontend/mvp-mockup-spec.md, screen 1.
export default async function Home({ params }: PageProps<'/[locale]'>) {
  const { locale } = await params;
  redirect({ href: '/explore', locale });
}
