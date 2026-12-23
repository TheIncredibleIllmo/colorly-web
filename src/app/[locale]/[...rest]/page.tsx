import { notFound } from 'next/navigation';

// Catches any unknown address under a locale so Next.js renders `src/app/[locale]/not-found.tsx`.
export default function CatchAllPage() {
  notFound();
}
