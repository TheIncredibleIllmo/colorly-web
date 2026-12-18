import { cn } from '@/lib/utils';

/** A paint's color as a circle; a clear product (no color, like a varnish) shows a hatch. */
export function Swatch({ hex, size = '2rem', label, className }: {
  hex?: string | null;
  size?: string;
  label?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-block shrink-0 rounded-full border',
        !hex && 'swatch-clear',
        className,
      )}
      // The hex comes from the API, so it is set inline; it is the one color not taken from the theme.
      style={{ width: size, height: size, backgroundColor: hex ?? undefined }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}
