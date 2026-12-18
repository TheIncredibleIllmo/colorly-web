import { Card } from 'primereact/card';
import { Link } from '@/i18n/navigation';
import { Swatch } from './Swatch';

/** A category (a brand's range) with its count and up to five preview colors; it opens the paint list. */
export function CategoryTile({ title, count, href, colors = [] }: { title: string; count: string; href: string; colors?: string[] }) {
  return (
    <Link href={href} className="tile">
      <Card className="tile">
        <div className="flex justify-content-between align-items-start gap-2">
          <span className="font-semibold text-lg">{title}</span>
          <span className="text-color-secondary">{count}</span>
        </div>
        {colors.length > 0 && (
          <div className="flex gap-1 mt-3">
            {colors.slice(0, 5).map((hex, index) => (
              <Swatch key={`${hex}-${index}`} hex={hex} size="1.25rem" />
            ))}
          </div>
        )}
      </Card>
    </Link>
  );
}
