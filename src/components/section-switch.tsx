'use client';

import { Link } from '@/i18n/navigation';

export interface SectionSwitchItem {
  href: string;
  label: string;
  active: boolean;
  testId: string;
}

/** Segmented switch so related views share one bottom-bar tab without adding another tab. */
export function SectionSwitch({
  ariaLabel,
  testId,
  items,
}: {
  ariaLabel: string;
  testId: string;
  items: readonly SectionSwitchItem[];
}) {
  return (
    <nav
      aria-label={ariaLabel}
      className="inline-flex w-full max-w-sm rounded-lg bg-muted p-1"
      data-testid={testId}
    >
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? 'page' : undefined}
          className={`inline-flex min-w-0 flex-1 items-center justify-center rounded-md px-2 py-1.5 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:px-3 ${
            item.active ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
          }`}
          data-testid={item.testId}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
