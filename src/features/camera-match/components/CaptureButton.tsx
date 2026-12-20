'use client';

import { CameraIcon, LoaderCircleIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * The capture button of every camera screen (Measure color, Read code): the same size, color and place, centered under the
 * picture. While the picture is being read it shows a spinner and cannot be pressed again.
 */
export function CaptureButton({ label, busyLabel, busy, disabled, onClick, testId }: {
  label: string;
  busyLabel: string;
  busy: boolean;
  disabled: boolean;
  onClick: () => void;
  testId: string;
}) {
  return (
    <Button size="lg" className="h-14 px-10 text-base" disabled={disabled || busy} onClick={onClick} data-testid={testId}>
      {busy ? <LoaderCircleIcon className="animate-spin" data-icon="inline-start" /> : <CameraIcon data-icon="inline-start" />}
      {busy ? busyLabel : label}
    </Button>
  );
}
