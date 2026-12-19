'use client';

import { MinusIcon, PlusIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { MAX_POT_QUANTITY } from '@/features/paints/constants';
import { useSetQuantity } from '../api/useSetQuantity';

/** "− 2 +": how many pots of this paint you own. One is the least; remove the paint with the box instead. */
export function QuantityStepper({ paintId, name, quantity }: { paintId: number; name: string; quantity: number }) {
  const t = useTranslations('existences');
  const setQuantity = useSetQuantity();
  const set = (next: number) => setQuantity.mutate({ paintId, quantity: next });

  return (
    <div role="group" aria-label={t('quantityOf', { name })} className="flex items-center gap-1" data-testid="quantity-stepper">
      <Button variant="outline" size="icon-sm" aria-label={t('decrease')} disabled={quantity <= 1} onClick={() => set(quantity - 1)}>
        <MinusIcon aria-hidden />
      </Button>
      <span className="min-w-6 text-center text-sm tabular-nums" aria-live="polite" data-testid="quantity-value" aria-label={t('quantity', { count: quantity })}>
        {quantity}
      </span>
      <span className="text-xs text-muted-foreground" aria-hidden>{t('quantityUnit', { count: quantity })}</span>
      <Button variant="outline" size="icon-sm" aria-label={t('increase')} disabled={quantity >= MAX_POT_QUANTITY} onClick={() => set(quantity + 1)}>
        <PlusIcon aria-hidden />
      </Button>
    </div>
  );
}
