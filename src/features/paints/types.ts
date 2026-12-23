import type { Schemas } from '@/lib/api-client';

export type ExploreBrand = Schemas['ExploreBrandDto'];
export type ExploreBrandPage = Schemas['ExploreBrandPageDto'];
export type ExploreCategory = Schemas['ExploreCategoryDto'];
export type PaintListItem = Schemas['PaintListItemDto'];
export type PaintListPage = Schemas['PaintListPage'];
export type PaintDetail = Schemas['PaintDetailDto'];
export type PaintMatch = Schemas['PaintMatchDto'];
export type Harmony = Schemas['HarmonyDto'];

/** What a list row needs; the Explore, Favorites and Existences lists each fill it from their own response. */
export type PaintRowData = Pick<PaintListItem, 'id' | 'name' | 'nameEs' | 'brand' | 'brandCode' | 'category' | 'finish' | 'hexCode' | 'isDiscontinued'>;
