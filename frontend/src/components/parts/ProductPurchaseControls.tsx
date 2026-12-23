'use client';

import { useState } from 'react';
import { AddToCartButton } from '@/components/home/AddToCartButton';
import type { AddCartItemPayload } from '@/types';

const SHIPPING_CHARGE = 80;

export function ProductPurchaseControls({ item }: { item: AddCartItemPayload }) {
  const [quantity, setQuantity] = useState(1);

  return (
    <div>
      <div className="flex items-stretch gap-2.5">
        <div className="min-w-0 flex-1">
          <AddToCartButton item={{ ...item, quantity }} disabled={item.availability === 'out of stock'} disabledLabel="Out of stock" />
        </div>
        <div role="group" aria-label="Product quantity" className="flex h-11 shrink-0 items-center overflow-hidden rounded-lg border border-neutral-300 bg-white">
          <button
            type="button"
            aria-label="Decrease quantity"
            disabled={quantity <= 1}
            onClick={() => setQuantity((current) => Math.max(1, current - 1))}
            className="flex h-full w-9 items-center justify-center text-lg font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#eab308] disabled:cursor-not-allowed disabled:text-neutral-300"
          >
            <span aria-hidden="true">-</span>
          </button>
          <output aria-live="polite" aria-label={`Quantity: ${quantity}`} className="min-w-7 text-center text-sm font-bold tabular-nums text-neutral-950">
            {quantity}
          </output>
          <button
            type="button"
            aria-label="Increase quantity"
            onClick={() => setQuantity((current) => current + 1)}
            className="flex h-full w-9 items-center justify-center text-lg font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#eab308]"
          >
            <span aria-hidden="true">+</span>
          </button>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-neutral-100 pt-3 text-sm">
        <span className="font-semibold text-neutral-600">Subtotal (incl. shipping)</span>
        <span aria-label="Subtotal" aria-live="polite" className="font-extrabold tabular-nums text-neutral-950">
          ${(item.price * quantity + SHIPPING_CHARGE).toFixed(2)}
        </span>
      </div>
    </div>
  );
}
