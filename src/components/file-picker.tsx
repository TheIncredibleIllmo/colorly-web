'use client';

import { LoaderCircleIcon, UploadIcon } from 'lucide-react';
import { useRef } from 'react';
import { Button } from '@/components/ui/button';

/**
 * The one look for choosing a file: a button with an upload icon that opens the system picker. The browser's own
 * "Choose file" widget is hidden (it cannot be styled or translated). `inputTestId` is the hidden input, for tests
 * that attach a file; `buttonTestId` the visible button.
 */
export function FilePicker({ label, accept, onFile, pending = false, variant, className, inputTestId, buttonTestId }: {
  label: string;
  accept: string;
  onFile: (file: File) => void;
  /** A file is being sent: the button is off and shows a spinner. */
  pending?: boolean;
  variant?: 'default' | 'outline' | 'ghost';
  className?: string;
  inputTestId?: string;
  buttonTestId?: string;
}) {
  const input = useRef<HTMLInputElement>(null);

  return (
    <>
      <input
        ref={input}
        type="file"
        accept={accept}
        className="hidden"
        tabIndex={-1}
        aria-hidden
        data-testid={inputTestId}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
          event.target.value = ''; // so the same file can be chosen again
        }}
      />
      <Button type="button" variant={variant} className={className} disabled={pending} onClick={() => input.current?.click()} data-testid={buttonTestId}>
        {pending ? <LoaderCircleIcon data-icon="inline-start" className="animate-spin" /> : <UploadIcon data-icon="inline-start" />}
        {label}
      </Button>
    </>
  );
}
