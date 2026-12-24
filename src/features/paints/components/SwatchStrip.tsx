import { cn } from '@/lib/utils';

const STRIP_HEIGHT = {
  /** 2rem tall strip for recipe and project cards. */
  sm: 'h-8',
  /** 3rem tall strip for category tiles. */
  md: 'h-12',
} as const;

export type SwatchStripSize = keyof typeof STRIP_HEIGHT;

/**
 * Several paint colors side by side in one rounded strip across a card, in equal parts with no gaps.
 * When there are more colors than `max`, a "+N" count sits beside the strip.
 */
export function SwatchStrip({
  colors,
  max,
  size = 'md',
  testId,
  overflowTestId,
}: {
  colors: readonly (string | null | undefined)[];
  max?: number;
  size?: SwatchStripSize;
  testId?: string;
  overflowTestId?: string;
}) {
  if (colors.length === 0) return null;
  const visible = max !== undefined ? colors.slice(0, max) : colors;
  const overflow = max !== undefined ? Math.max(0, colors.length - max) : 0;

  return (
    <div className="flex items-center gap-2" data-testid={testId}>
      <div
        className={cn(
          'flex min-w-0 flex-1 overflow-hidden rounded-lg border',
          STRIP_HEIGHT[size],
        )}
        aria-hidden="true"
      >
        {visible.map((hex, index) => (
          <span
            key={`${hex ?? 'clear'}-${index}`}
            className={cn('h-full flex-1', !hex && 'swatch-clear')}
            // Hex colors come from the API; inline backgroundColor is the one documented exception to theme tokens.
            style={hex ? { backgroundColor: hex } : undefined}
          />
        ))}
      </div>
      {overflow > 0 && (
        <span
          className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums"
          data-testid={overflowTestId}
        >
          +{overflow}
        </span>
      )}
    </div>
  );
}
