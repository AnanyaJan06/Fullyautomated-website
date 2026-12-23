'use client';

import { useState } from 'react';
import Link from 'next/link';
import { cartService } from '@/services/cart.service';
import type { AddCartItemPayload } from '@/types';

export function AddToCartButton({
  item,
  priceOnIdle,
  priceButtonStyle = 'yellow',
  disabled = false,
  disabledLabel = 'Unavailable',
}: {
  item: AddCartItemPayload;
  priceOnIdle?: number;
  priceButtonStyle?: 'yellow' | 'neutral';
  disabled?: boolean;
  disabledLabel?: string;
}) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'added' | 'error'>('idle');

  async function handleAddToCart() {
    setStatus('loading');
    try {
      await cartService.addItem(item);
      setStatus('added');
    } catch {
      setStatus('error');
    }
  }

  if (typeof priceOnIdle === 'number') {
    return (
      <div>
        <div className="flex min-h-[38px] w-full flex-wrap items-center justify-between gap-2">
          <p className="shrink-0 text-base sm:text-lg font-extrabold text-neutral-950">
            ${priceOnIdle.toFixed(2)}
          </p>

          <div className="flex flex-1 justify-end">
            {status === 'added' ? (
              <Link
                href="/cart"
                className="inline-flex whitespace-nowrap items-center justify-center rounded-lg bg-[#facc15] px-2.5 py-2 text-xs font-bold text-neutral-950 transition-all duration-200 hover:bg-[#eab308] active:scale-[0.98]"
              >
                Checkout
              </Link>
            ) : (
              <button
                type="button"
                disabled={status === 'loading' || disabled}
                onClick={handleAddToCart}
                aria-label={status === 'loading' ? 'Adding item to cart' : 'Add to cart'}
                aria-live="polite"
                className={`inline-flex whitespace-nowrap items-center justify-center gap-1.5 rounded-lg px-3 sm:px-3.5 py-2 text-xs font-extrabold shadow-sm transition-colors duration-200 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-65 ${
                  priceButtonStyle === 'neutral'
                    ? 'border border-[#454646] bg-[#454646] text-white hover:border-[#facc15] hover:bg-[#facc15] hover:text-neutral-950 focus-visible:outline-[#facc15]'
                    : 'bg-[#facc15] text-neutral-950 hover:bg-neutral-950 hover:text-white focus-visible:outline-neutral-950'
                }`}
              >
                {status === 'loading' && (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"    
                    fill="none"
                    className="h-3.5 w-3.5 animate-spin text-current"
                  >
                    <circle
                      cx="12"
                      cy="12"
                      r="9"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      className="opacity-25"
                    />
                    <path
                      d="M21 12a9 9 0 0 0-9-9"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
                {status !== 'loading' && <span>{disabled ? disabledLabel : 'Add to Cart'}</span>}
              </button>
            )}
          </div>
        </div>
        {status === 'error' && (
          <p className="animate-fade-in mt-1 text-[11px] font-medium text-red-600">
            Could not add to cart. Check backend connection.
          </p>
        )}
      </div>
    );
  }

  if (status === 'added') {
    return (
      <div className="animate-scale-in">
        <Link
          href="/cart"
          className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#facc15] px-3 py-2.5 text-xs font-bold text-neutral-950 transition-all duration-200 hover:bg-[#eab308] active:scale-[0.98]"
        >
          Checkout
        </Link>
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        disabled={status === 'loading' || disabled}
        onClick={handleAddToCart}
        aria-label={status === 'loading' ? 'Adding item to cart' : 'Add to cart'}
        aria-live="polite"
        className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-neutral-900 px-4 py-2.5 text-xs font-bold text-white transition-all duration-200 hover:bg-[#facc15] hover:text-neutral-950 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#eab308] disabled:cursor-not-allowed disabled:opacity-65"
      >
        {status === 'loading' && (
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            className="h-3.5 w-3.5 animate-spin text-white"
          >
            <circle
              cx="12"
              cy="12"
              r="9"
              stroke="currentColor"
              strokeWidth="2.5"
              className="opacity-25"
            />
            <path
              d="M21 12a9 9 0 0 0-9-9"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
        )}
        {status !== 'loading' && 'Add to Cart'}
      </button>
      {status === 'error' && (
        <p className="animate-fade-in mt-1 text-[11px] font-medium text-red-600">
          Could not add to cart. Check backend connection.
        </p>
      )}
    </div>
  );
}
