import { Card } from '@/components/ui/card';
import { Link } from '@/i18n/navigation';
import { Swatch } from './Swatch';

/** A category (a brand's range) with its count and up to five preview colors; it opens the paint list. */
export function CategoryTile({ title, count, href, colors = [] }: { title: string; count: string; href: string; colors?: string[] }) {
  return (
    <Link href={href} className="group/tile block h-full rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
      <Card className="h-full gap-3 px-4 transition-shadow group-hover/tile:ring-2 group-hover/tile:ring-primary">
        <div className="flex items-start justify-between gap-2">
          <span className="line-clamp-2 min-w-0 break-words font-heading text-base font-semibold">{title}</span>
          <span className="shrink-0 text-muted-foreground">{count}</span>
        </div>
        {colors.length > 0 && (
          <div className="flex gap-1">
            {colors.slice(0, 5).map((hex, index) => (
              <Swatch key={`${hex}-${index}`} hex={hex} size="1.25rem" />
            ))}
          </div>
        )}
      </Card>
    </Link>
  );
}
