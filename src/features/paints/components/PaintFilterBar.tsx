'use client';

import { useTranslations } from 'next-intl';
import { Dropdown } from 'primereact/dropdown';
import { SelectButton } from 'primereact/selectbutton';
import { useExploreBrand } from '../api/useExploreBrand';
import { useExploreBrands } from '../api/useExploreBrands';
import { type Availability, COLOR_FAMILIES, type PaintFilters, type Sort, SORTS } from '../lib/paintFilters';

// The chips' colors: a typical paint of each family, not the paints' own colors.
const CHIP_COLORS: Record<(typeof COLOR_FAMILIES)[number], string> = {
  Red: '#C62828', Orange: '#EF6C00', Yellow: '#F9A825', Green: '#2E7D32', Blue: '#1565C0', Purple: '#6A1B9A',
  Pink: '#D81B60', Brown: '#6D4C41', White: '#FAFAFA', Grey: '#9E9E9E', Black: '#212121',
};

/**
 * The paint list's filters: color family chips, availability, sort, and brand and category when the list is not
 * already one brand's. "Mine" and "Favorites" come with sign-in; finish waits for catalog data that has it.
 */
export function PaintFilterBar({ filters, onChange, showBrand }: {
  filters: PaintFilters;
  onChange: (next: PaintFilters) => void;
  showBrand: boolean;
}) {
  const t = useTranslations('paints');
  const brands = useExploreBrands();
  const brandPage = useExploreBrand(showBrand ? filters.brandId : undefined);

  return (
    <div className="flex flex-column gap-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('colorFamily.label')}>
        {COLOR_FAMILIES.map((family) => {
          const pressed = filters.colorFamily === family;
          return (
            <button
              key={family}
              type="button"
              className="swatch color-chip"
              style={{ backgroundColor: CHIP_COLORS[family] }}
              aria-pressed={pressed}
              aria-label={t(`colorFamily.${family}`)}
              title={t(`colorFamily.${family}`)}
              onClick={() => onChange({ ...filters, colorFamily: pressed ? undefined : family })}
            />
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2 align-items-center">
        {showBrand && (
          <>
            <Dropdown
              aria-label={t('allBrands')}
              placeholder={t('allBrands')}
              value={filters.brandId ?? null}
              options={brands.data?.filter((brand) => brand.paintCount > 0) ?? []}
              optionLabel="name"
              optionValue="id"
              showClear
              onChange={(event) => onChange({ ...filters, brandId: event.value ?? undefined, category: undefined })}
            />
            {filters.brandId !== undefined && (brandPage.data?.categories.length ?? 0) > 0 && (
              <Dropdown
                aria-label={t('allCategories')}
                placeholder={t('allCategories')}
                value={filters.category ?? null}
                options={brandPage.data?.categories.map((category) => category.name) ?? []}
                showClear
                onChange={(event) => onChange({ ...filters, category: event.value ?? undefined })}
              />
            )}
          </>
        )}
        <SelectButton
          value={filters.availability}
          unselectable={false}
          options={(['any', 'available', 'discontinued'] as Availability[]).map((value) => ({ value, label: t(`availability.${value}`) }))}
          onChange={(event) => onChange({ ...filters, availability: event.value as Availability })}
        />
        <Dropdown
          aria-label={t('sort.label')}
          value={filters.sort}
          options={SORTS.map((value) => ({ value, label: `${t('sort.label')}: ${t(`sort.${value}`)}` }))}
          onChange={(event) => onChange({ ...filters, sort: event.value as Sort })}
        />
      </div>
    </div>
  );
}
