'use client';

import { BookOpenIcon, CheckIcon, CopyIcon, LoaderCircleIcon, Trash2Icon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';
import { BackToTop } from '@/components/back-to-top';
import { ExistencesSwitch } from '@/components/existences-switch';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/config/routes';
import { QuantityStepper } from '@/features/inventory/components/QuantityStepper';
import { LoadError } from '@/features/paints/components/LoadError';
import { PaintDetailDialog } from '@/features/paints/components/PaintDetailDialog';
import { Swatch } from '@/features/paints/components/Swatch';
import { paintName, paintSubtitle } from '@/features/paints/lib/display';
import { Link } from '@/i18n/navigation';
import {
  fetchAllShoppingListItems,
  useAddFromRecipes,
  useBuyShoppingItem,
  useRemoveShoppingItem,
  useSetShoppingQuantity,
  useShoppingList,
} from '../api/useShoppingList';
import { SHOPPING_LIST_SKELETON_ROWS } from '../constants';
import { formatShoppingList } from '../lib/formatShoppingList';

/** Private list of paints to buy, grouped by brand and code in shop-rack order. */
export function ShoppingListView() {
  const t = useTranslations('shoppingList');
  const tp = useTranslations('paints');
  const locale = useLocale();
  const list = useShoppingList();
  const setQuantity = useSetShoppingQuantity();
  const buy = useBuyShoppingItem();
  const remove = useRemoveShoppingItem();
  const addFromRecipes = useAddFromRecipes();
  const [copying, setCopying] = useState(false);
  const [openPaintId, setOpenPaintId] = useState<number>();

  const items = list.data?.pages.flatMap((page) => page.items) ?? [];
  const total = list.data?.pages[0]?.total;

  const copyOrShare = async () => {
    setCopying(true);
    try {
      const allItems = await fetchAllShoppingListItems();
      const text = formatShoppingList(allItems, locale);
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({ title: t('title'), text });
      } else {
        await navigator.clipboard.writeText(text);
        toast.success(t('copied'));
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      toast.error(t('copyError'));
    } finally {
      setCopying(false);
    }
  };

  return (
    <section className="flex flex-col gap-4" data-testid="shopping-list-view">
      <ExistencesSwitch active="shopping-list" />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h1 className="font-heading text-lg font-semibold">{t('title')}</h1>
          {total !== undefined && (
            <span className="text-sm text-muted-foreground tabular-nums" data-testid="shopping-list-count">
              {t('count', { count: total })}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={addFromRecipes.isPending}
            onClick={() => addFromRecipes.mutate(undefined)}
            data-testid="add-from-recipes"
          >
            {addFromRecipes.isPending ? (
              <LoaderCircleIcon data-icon="inline-start" className="animate-spin" aria-hidden />
            ) : (
              <BookOpenIcon data-icon="inline-start" aria-hidden />
            )}
            {t('addFromRecipes')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={copying || items.length === 0}
            onClick={() => void copyOrShare()}
            data-testid="copy-shopping-list"
          >
            {copying ? (
              <LoaderCircleIcon data-icon="inline-start" className="animate-spin" aria-hidden />
            ) : (
              <CopyIcon data-icon="inline-start" aria-hidden />
            )}
            {t('copyList')}
          </Button>
        </div>
      </div>

      {list.isError && <LoadError onRetry={() => list.refetch()} />}

      {list.isPending ? (
        <div className="flex flex-col gap-2" data-testid="shopping-list-loading">
          {Array.from({ length: SHOPPING_LIST_SKELETON_ROWS }, (_, index) => <Skeleton key={index} className="h-16" />)}
        </div>
      ) : items.length === 0 && !list.isError ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center" data-testid="shopping-list-empty">
          <p className="max-w-md text-muted-foreground">{t('empty')}</p>
          <Button variant="outline" nativeButton={false} render={<Link href={ROUTES.explore} />} data-testid="shopping-list-browse">
            {t('emptyAction')}
          </Button>
        </div>
      ) : (
        <ul>
          {items.map((item) => {
            const name = paintName(item, locale);
            return (
              <li
                key={item.paintId}
                className="flex flex-col gap-2 border-b py-3 sm:flex-row sm:items-center sm:gap-3"
                data-testid="shopping-list-row"
                data-paint-id={item.paintId}
              >
                <button
                  type="button"
                  className="flex min-w-0 flex-1 items-center gap-3 rounded-md px-1 text-left outline-none hover:bg-muted/50 focus-visible:bg-muted/50"
                  onClick={() => setOpenPaintId(item.paintId)}
                >
                  <Swatch hex={item.hexCode} />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="line-clamp-2 break-words font-medium">{name}</span>
                    <span className="line-clamp-2 break-words text-sm text-muted-foreground">{paintSubtitle(item)}</span>
                    {(item.finish || item.isDiscontinued || item.potsOwned > 0 || item.isLow) && (
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                        {item.finish && <Badge variant="info">{item.finish}</Badge>}
                        {item.isDiscontinued && <Badge variant="warning">{tp('discontinued')}</Badge>}
                        {item.potsOwned > 0 && (
                          <span className="text-xs text-muted-foreground tabular-nums" data-testid="shopping-pots-owned">
                            {t('potsOwned', { count: item.potsOwned })}
                          </span>
                        )}
                        {item.isLow && (
                          <Badge variant="warning" data-testid="shopping-low-badge">
                            {t('runningLow')}
                          </Badge>
                        )}
                      </span>
                    )}
                  </span>
                </button>
                <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 pl-11 sm:pl-0">
                  <QuantityStepper
                    name={name}
                    quantity={item.quantity}
                    onChange={(quantity) => setQuantity.mutate({ paintId: item.paintId, quantity })}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => buy.mutate(item.paintId)}
                    data-testid="shopping-bought"
                  >
                    <CheckIcon data-icon="inline-start" aria-hidden />
                    {t('bought')}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t('remove', { name })}
                    onClick={() => remove.mutate(item.paintId)}
                    data-testid="shopping-remove"
                  >
                    <Trash2Icon aria-hidden />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {list.hasNextPage && (
        <Button
          className="self-center"
          variant="outline"
          size="lg"
          disabled={list.isFetchingNextPage}
          onClick={() => list.fetchNextPage()}
          data-testid="shopping-list-load-more"
        >
          {list.isFetchingNextPage && <LoaderCircleIcon data-icon="inline-start" className="animate-spin" />}
          {t('loadMore')}
        </Button>
      )}

      <BackToTop />

      <PaintDetailDialog paintId={openPaintId} onClose={() => setOpenPaintId(undefined)} />
    </section>
  );
}
