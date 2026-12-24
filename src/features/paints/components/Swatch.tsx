import { cn } from '@/lib/utils';

const SWATCH_SIZE = {
  /** Compact inline color preview (2rem): harmony target, measured color, mix result/target pair. */
  sm: 'size-8 rounded-lg',
  /** Table row color square (2.5rem): Admin > Paints. */
  compact: 'size-10 rounded-lg',
  /** Standard color square (3rem): pickers, ingredients, steps, shopping list, scan results, offline lists. */
  md: 'size-12 rounded-lg',
  /** Prominent mix preview square (4.5rem): Mix result and Recipe estimated mix. */
  lg: 'size-18 rounded-xl',
  /** Full-height left block (5rem wide, min 5rem tall): PaintRow and MatchResults. */
  row: 'w-20 min-h-20 self-stretch rounded-xl',
  /** Full-width color band (7rem tall): PaintDetailDialog. */
  band: 'block h-28 w-full rounded-xl',
} as const;

export type SwatchSize = keyof typeof SWATCH_SIZE;

/** A paint's color as a rounded square; a clear product (no color, like a varnish) shows a hatch. */
export function Swatch({ hex, size = 'md', label }: {
  hex?: string | null;
  size?: SwatchSize;
  label?: string;
}) {
  return (
    <span
      className={cn(
        'inline-block shrink-0 border',
        SWATCH_SIZE[size],
        !hex && 'swatch-clear',
      )}
      // The hex comes from the API, so it is set inline; it is the one color not taken from the theme.
      style={hex ? { backgroundColor: hex } : undefined}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}
