'use client';

import { SearchIcon, XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ComponentProps, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

/**
 * A text field with a search icon at its start and a clear button when it has text. Its placeholder is also its
 * accessible name. A phone keyboard must leave what is typed alone: no capital letter at the start, no autocorrect
 * ("Monument" must not become another word), no spell check.
 */
export function SearchField({ className, placeholder, value, onChange, ref, ...props }: ComponentProps<typeof Input>) {
  const t = useTranslations('common');
  const innerRef = useRef<HTMLInputElement>(null);
  const hasValue = typeof value === 'string' ? value.length > 0 : Boolean(value);

  const setRef = (node: HTMLInputElement | null) => {
    innerRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };

  const clear = () => {
    const input = innerRef.current;
    if (!input) return;
    // Update the native value and emit an input event so React's controlled onChange fires everywhere SearchField is used.
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    setter?.call(input, '');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.focus();
  };

  return (
    <div className="relative w-full">
      <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input
        ref={setRef}
        className={cn(
          'h-9 pl-8 [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none',
          hasValue && 'pr-8',
          className,
        )}
        placeholder={placeholder}
        aria-label={placeholder}
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="search"
        value={value}
        onChange={onChange}
        {...props}
      />
      {hasValue && (
        <button
          type="button"
          className="absolute top-1/2 right-1.5 flex size-6 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={t('clearSearch')}
          data-testid="search-clear"
          onClick={clear}
        >
          <XIcon className="size-3.5" aria-hidden />
        </button>
      )}
    </div>
  );
}
