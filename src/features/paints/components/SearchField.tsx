import { SearchIcon } from 'lucide-react';
import type { ComponentProps } from 'react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

/**
 * A text field with a search icon at its start. Its placeholder is also its accessible name. A phone keyboard must leave what
 * is typed alone: no capital letter at the start, no autocorrect ("Monument" must not become another word), no spell check.
 */
export function SearchField({ className, placeholder, ...props }: ComponentProps<typeof Input>) {
  return (
    <div className="relative w-full">
      <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input className={cn('h-9 pl-8', className)} placeholder={placeholder} aria-label={placeholder} autoCapitalize="off" autoCorrect="off" spellCheck={false} enterKeyHint="search" {...props} />
    </div>
  );
}
