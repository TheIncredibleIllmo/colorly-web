import { setRequestLocale } from 'next-intl/server';
import { MatchView } from '@/features/camera-match/components/MatchView';

// Camera color match. See docs/mvp-mockup-spec.md, screen 2.
export default async function MatchPage({ params }: PageProps<'/[locale]/match'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <MatchView />;
}
