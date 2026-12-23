'use client';

import { BanIcon, HeartIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Toggle } from '@/components/ui/toggle';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { SearchField } from './SearchField';
import { useExploreBrand } from '../api/useExploreBrand';
import { useExploreBrands } from '../api/useExploreBrands';
import { MAX_SEARCH_LENGTH } from '../constants';
import { type Availability, COLOR_FILTERS, type Finish, FINISHES, type PaintFilters, NO_COLOR, type Sort, SORTS } from '../lib/paintFilters';

// The chips' colors: a typical paint of each family, not the paints' own colors.
const CHIP_COLORS: Record<Exclude<(typeof COLOR_FILTERS)[number], typeof NO_COLOR>, string> = {
  Red: '#C62828', Orange: '#EF6C00', Yellow: '#F9A825', Green: '#2E7D32', Blue: '#1565C0', Purple: '#6A1B9A',
  Pink: '#D81B60', Brown: '#6D4C41', White: '#FAFAFA', Grey: '#9E9E9E', Black: '#212121',
};

const AVAILABILITIES: Availability[] = ['any', 'available', 'discontinued'];
type OwnedChoice = 'owned' | 'notOwned';

/** A single-choice select; its first item (value null) is the "all" choice that clears it. */
function FilterSelect<T extends string | number>({ label, value, items, onChange }: {
  label: string;
  value: T | null;
  items: { value: T | null; label: string }[];
  onChange: (value: T | null) => void;
}) {
  return (
    <Select items={items} value={value} onValueChange={(next) => onChange(next as T | null)}>
      <SelectTrigger aria-label={label} className="h-9">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={String(item.value)} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/**
 * The paint list's filters: color family chips, finish, availability, Mine/Favorites when signed in, sort, and brand
 * and category when the list is not already one brand's.
 */
export function PaintFilterBar({ filters, onChange, showBrand, collection, search, signedIn = false }: {
  filters: PaintFilters;
  onChange: (next: PaintFilters) => void;
  showBrand: boolean;
  /** A text filter (name or code) as the first control; the owner debounces it into `filters.q`. Explore passes it. */
  search?: { value: string; onChange: (value: string) => void };
  /** Which saved list this is, if any: its default order is when you saved the paint, not the catalog's. */
  collection?: 'favorites' | 'existences';
  /** Personal filters (Mine and Favorites) only appear when the visitor is signed in. */
  signedIn?: boolean;
}) {
  const t = useTranslations('paints');
  const brands = useExploreBrands();
  // A brand's categories are a filter on its own list too, so the brand's page is read whenever a brand is chosen.
  const brandPage = useExploreBrand(filters.brandId);
  const categories = brandPage.data?.categories ?? [];
  // When browsing the catalog without a search query, "Catalog order" is omitted and Name is the default sort.
  // Search ("Best match") and personal collections ("Recently saved" / "Recently added") keep their contextual default.
  const hasContextualDefault = Boolean(filters.q || collection);
  const defaultSort = filters.q ? 'defaultSearch' : collection === 'favorites' ? 'defaultFavorites' : 'defaultExistences';
  const menuSorts = hasContextualDefault ? SORTS : SORTS.filter((value) => value !== 'default');
  const activeSort = !hasContextualDefault && filters.sort === 'default' ? 'name' : filters.sort;
  const showMine = signedIn && collection !== 'existences';
  const showFavorites = signedIn && collection !== 'favorites';
  const ownedValue: OwnedChoice | null = filters.owned === undefined ? null : filters.owned ? 'owned' : 'notOwned';

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('colorFamily.label')}>
        {COLOR_FILTERS.map((family) => {
          const pressed = filters.colorFamily === family;
          return (
            <button
              key={family}
              type="button"
              className="flex size-7 items-center justify-center rounded-full border outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:ring-3 aria-pressed:ring-primary aria-pressed:ring-offset-2 aria-pressed:ring-offset-background"
              style={family === NO_COLOR ? undefined : { backgroundColor: CHIP_COLORS[family] }}
              aria-pressed={pressed}
              aria-label={t(`colorFamily.${family}`)}
              title={t(`colorFamily.${family}`)}
              onClick={() => onChange({ ...filters, colorFamily: pressed ? undefined : family })}
            >
              {family === NO_COLOR && <BanIcon className="size-4 text-muted-foreground" aria-hidden />}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {search && (
          <div className="w-full sm:w-64">
            <SearchField type="search" placeholder={t('search')} maxLength={MAX_SEARCH_LENGTH} value={search.value} onChange={(event) => search.onChange(event.target.value)} data-testid="paint-search-filter" />
          </div>
        )}
        {showBrand && (
          <FilterSelect
            label={t('allBrands')}
            value={filters.brandId ?? null}
            items={[
              { value: null, label: t('allBrands') },
              ...(brands.data ?? []).filter((brand) => brand.paintCount > 0).map((brand) => ({ value: brand.id, label: brand.name })),
            ]}
            onChange={(brandId) => onChange({ ...filters, brandId: brandId ?? undefined, category: undefined })}
          />
        )}
        {filters.brandId !== undefined && categories.length > 0 && (
          <FilterSelect
            label={t('allCategories')}
            value={filters.category ?? null}
            items={[
              { value: null, label: t('allCategories') },
              ...categories.map((category) => ({ value: category.name, label: category.name })),
            ]}
            onChange={(category) => onChange({ ...filters, category: category ?? undefined })}
          />
        )}
        <FilterSelect<Finish>
          label={t('finish.label')}
          value={filters.finish ?? null}
          items={[
            { value: null, label: t('finish.all') },
            ...FINISHES.map((finish) => ({ value: finish, label: t(`finish.${finish}`) })),
          ]}
          onChange={(finish) => onChange({ ...filters, finish: finish ?? undefined })}
        />
        {showMine && (
          <FilterSelect<OwnedChoice>
            label={t('mine')}
            value={ownedValue}
            items={[
              { value: null, label: t('mineAny') },
              { value: 'owned', label: t('mineOwned') },
              { value: 'notOwned', label: t('mineNotOwned') },
            ]}
            onChange={(choice) => onChange({ ...filters, owned: choice === null ? undefined : choice === 'owned' })}
          />
        )}
        {showFavorites && (
          <Toggle
            variant="outline"
            size="lg"
            pressed={Boolean(filters.favorite)}
            onPressedChange={(pressed) => onChange({ ...filters, favorite: pressed || undefined })}
            data-testid="favorites-filter"
          >
            <HeartIcon className={`text-pink-600 dark:text-pink-400 ${filters.favorite ? 'fill-current' : ''}`} aria-hidden />
            {t('favoritesOnly')}
          </Toggle>
        )}
        <ToggleGroup
          aria-label={t('availability.label')}
          variant="outline"
          spacing={0}
          value={[filters.availability]}
          onValueChange={(value) => {
            const next = value[0] as Availability | undefined;
            if (next) onChange({ ...filters, availability: next }); // pressing the chosen one keeps it
          }}
        >
          {AVAILABILITIES.map((value) => (
            <ToggleGroupItem key={value} value={value} className="h-9">
              {t(`availability.${value}`)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <FilterSelect
          label={t('sort.label')}
          value={activeSort}
          items={menuSorts.map((value) => ({ value, label: `${t('sort.label')}: ${t(`sort.${value === 'default' ? defaultSort : value}`)}` }))}
          onChange={(sort) => sort && onChange({ ...filters, sort: sort as Sort })}
        />
      </div>
    </div>
  );
}
