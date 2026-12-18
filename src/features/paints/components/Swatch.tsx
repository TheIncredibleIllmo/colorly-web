/** A paint's color as a circle; a clear product (no color, like a varnish) shows a hatch. */
export function Swatch({ hex, size = '2rem', label }: { hex?: string | null; size?: string; label?: string }) {
  return (
    <span
      className={hex ? 'swatch' : 'swatch swatch-clear'}
      style={{ width: size, height: size, backgroundColor: hex ?? undefined }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}
