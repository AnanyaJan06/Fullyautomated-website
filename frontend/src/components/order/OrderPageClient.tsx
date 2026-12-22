'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { cartService } from '@/services/cart.service';
import { CheckoutPageClient } from '@/components/checkout/CheckoutPageClient';
import {
  AUTOMOBILIC_EASE,
  AnimatedPrice,
  IconSpinner,
  IconTrash,
} from '@/components/order/OrderCheckoutUI';
import type { CartData, CartItem } from '@/types';

const CONDITION_STYLES: Record<CartItem['condition'], { label: string; className: string }> = {
  new: {
    label: 'OEM NEW',
    className: 'bg-emerald-600 text-white',
  },
  refurbished: {
    label: 'REMANUFACTURED',
    className: 'bg-[#facc15] text-neutral-950',
  },
  used: {
    label: 'TESTED USED',
    className: 'bg-neutral-800 text-white',
  },
};

function CartLoadingSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading order details"
      className="animate-fade-in grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start"
    >
      <div className="space-y-5 lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 bg-white px-5 py-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="h-7 w-7 shrink-0 rounded-full skeleton-shimmer" />
            <div className="h-4 w-44 rounded skeleton-shimmer sm:w-56" />
          </div>
          <div className="h-4 w-28 rounded skeleton-shimmer" />
        </div>

        {Array.from({ length: 2 }).map((_, index) => (
          <div
            key={index}
            className="space-y-5 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex flex-col gap-5 sm:flex-row">
              <div className="h-36 w-full shrink-0 rounded-xl skeleton-shimmer sm:w-40" />
              <div className="flex-1 space-y-3">
                <div className="flex justify-between gap-4">
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-44 rounded skeleton-shimmer" />
                    <div className="h-5 w-3/4 rounded skeleton-shimmer" />
                  </div>
                  <div className="h-6 w-20 rounded skeleton-shimmer" />
                </div>
                <div className="h-3.5 w-full rounded skeleton-shimmer" />
                <div className="h-9 w-36 rounded-xl skeleton-shimmer" />
              </div>
            </div>
            <div className="h-20 w-full rounded-xl skeleton-shimmer" />
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="h-20 rounded-xl skeleton-shimmer" />
              <div className="h-20 rounded-xl skeleton-shimmer" />
              <div className="h-20 rounded-xl skeleton-shimmer" />
            </div>
          </div>
        ))}
      </div>

      <aside className="space-y-5 lg:col-span-4">
        <div className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
          <div className="h-6 w-48 rounded skeleton-shimmer" />
          <div className="h-16 w-full rounded-xl skeleton-shimmer" />
          <div className="h-16 w-full rounded-xl skeleton-shimmer" />
          <div className="space-y-2.5 pt-2">
            <div className="h-4 w-full rounded skeleton-shimmer" />
            <div className="h-4 w-5/6 rounded skeleton-shimmer" />
            <div className="h-6 w-full rounded skeleton-shimmer" />
          </div>
          <div className="h-12 w-full rounded-xl skeleton-shimmer" />
        </div>
      </aside>
    </div>
  );
}

export function OrderPageClient({ pageTitle = 'Shopping Cart' }: { pageTitle?: string }) {
  const reduceMotion = useReducedMotion();
  const [cart, setCart] = useState<CartData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [busyPartId, setBusyPartId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [premiumLaborWarranty, setPremiumLaborWarranty] = useState<boolean | null>(null);
  const [liftgateRequired, setLiftgateRequired] = useState<boolean | null>(null);
  const [isUpdatingOptions, setIsUpdatingOptions] = useState(false);
  const [checkoutStarted, setCheckoutStarted] = useState(false);
  const [checkoutComplete, setCheckoutComplete] = useState(false);
  const [checkoutSubmitting, setCheckoutSubmitting] = useState(false);

  useEffect(() => {
    const cached = cartService.getCachedCart();
    if (cached) {
      setCart(cached);
      setPremiumLaborWarranty(typeof cached.premiumLaborWarranty === 'boolean' ? cached.premiumLaborWarranty : null);
      setLiftgateRequired(typeof cached.liftgateRequired === 'boolean' ? cached.liftgateRequired : null);
    }

    setIsLoading(true);
    cartService
      .getCart()
      .then((freshCart) => {
        setCart(freshCart);
        setPremiumLaborWarranty(typeof freshCart.premiumLaborWarranty === 'boolean' ? freshCart.premiumLaborWarranty : null);
        setLiftgateRequired(typeof freshCart.liftgateRequired === 'boolean' ? freshCart.liftgateRequired : null);
      })
      .catch((err) => {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Unable to sync order cart with database. Please ensure the backend server is running.'
        );
      })
      .finally(() => {
        setIsLoading(false);
      });

  }, []);

  async function handleProceedToCheckout() {
    if (!cart || cart.items.length === 0) return;
    if (premiumLaborWarranty === null || liftgateRequired === null) {
      setErrorMsg('Please select both additional order options before checkout.');
      return;
    }
    setErrorMsg('');
    setCheckoutStarted(true);
  }

  async function handleQuantityChange(partId: string, nextQty: number) {
    setBusyPartId(partId);
    setErrorMsg('');
    try {
      const updated =
        nextQty <= 0
          ? await cartService.removeItem(partId)
          : await cartService.updateItem(partId, { quantity: nextQty });
      setCart(updated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update item quantity.');
    } finally {
      setBusyPartId(null);
    }
  }

  async function handleRemoveItem(partId: string) {
    setBusyPartId(partId);
    setErrorMsg('');
    try {
      const updated = await cartService.removeItem(partId);
      setCart(updated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to remove part from cart.');
    } finally {
      setBusyPartId(null);
    }
  }

  async function handleAdditionalOptionChange(option: 'premiumLaborWarranty' | 'liftgateRequired', value: boolean) {
    setIsUpdatingOptions(true);
    setErrorMsg('');
    try {
      const updated = await cartService.updateSettings({ [option]: value });
      setCart(updated);
      setPremiumLaborWarranty(typeof updated.premiumLaborWarranty === 'boolean' ? updated.premiumLaborWarranty : null);
      setLiftgateRequired(typeof updated.liftgateRequired === 'boolean' ? updated.liftgateRequired : null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update order options.');
    } finally {
      setIsUpdatingOptions(false);
    }
  }

  const items = cart?.items || [];
  const summary = cart?.summary || {
    totalQuantity: 0,
    partsSubtotal: 0,
    warrantyTotal: 0,
    premiumLaborWarrantyCost: 0,
    liftgateCost: 0,
    coreChargeTotal: 0,
    shippingCost: 0,
    grandTotal: 0,
  };

  return (
    <main className="min-h-screen bg-neutral-50 pb-20">
      <div className="mx-auto max-w-[1440px] px-4 pt-6 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-neutral-500">
          <Link href="/" className="transition hover:text-neutral-900">Home</Link>
          <span aria-hidden="true">/</span>
          {checkoutStarted ? (
            <>
              <span className="text-neutral-600">Shopping Cart</span>
              <span aria-hidden="true">/</span>
              <span aria-current="page" className="font-semibold text-neutral-800">Checkout</span>
            </>
          ) : (
            <span aria-current="page" className="font-semibold text-neutral-800">{pageTitle}</span>
          )}
        </nav>
        <div className="relative mt-3 flex flex-wrap items-center gap-5">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">{pageTitle}</h1>
            <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-neutral-950 px-2.5 text-xs font-extrabold tabular-nums text-[#facc15]">
              {summary.totalQuantity}
            </span>
          </div>
          <Link
            href="/parts"
            className="inline-flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-xs font-extrabold text-neutral-800 transition hover:border-neutral-900 hover:bg-neutral-50 lg:absolute lg:left-[54%] lg:top-1/2 lg:-translate-y-1/2"
          >
            Continue Shopping <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
      <div className="mx-auto mt-5 max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <AnimatePresence>
          {errorMsg && (
            <motion.div
              role="alert"
              initial={reduceMotion ? false : { opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.22, ease: AUTOMOBILIC_EASE }}
              className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-xs font-semibold text-red-800 shadow-sm"
            >
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={() => setErrorMsg('')}
                className="shrink-0 font-bold text-red-950 underline hover:opacity-80"
              >
                Dismiss
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {isLoading && items.length === 0 ? (
          <CartLoadingSkeleton />
        ) : items.length === 0 && !checkoutStarted ? (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: AUTOMOBILIC_EASE }}
            className="rounded-2xl border border-neutral-200 bg-white p-10 text-center shadow-sm sm:p-16"
          >
            <motion.div
              initial={reduceMotion ? false : { scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.4, delay: 0.08, ease: AUTOMOBILIC_EASE }}
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-yellow-50 text-[#8a6b00] ring-1 ring-inset ring-yellow-200"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-8 w-8"
              >
                <path d="M3 4h2l2.1 11.1a2 2 0 0 0 2 1.6h8.7a2 2 0 0 0 1.9-1.5L21 8H6" />
                <circle cx="10" cy="20" r="1" />
                <circle cx="18" cy="20" r="1" />
              </svg>
            </motion.div>
            <h2 className="mt-5 text-xl font-black tracking-tight text-neutral-900 sm:text-2xl">
              Your order cart is empty
            </h2>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-neutral-500 sm:text-sm">
              Browse our verified OEM and remanufactured auto parts catalog to add engines, transmissions, or drivetrain components to your order.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/parts"
                className="inline-flex items-center gap-2 rounded-xl bg-[#facc15] px-6 py-3 text-xs font-extrabold text-neutral-950 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#eab308] hover:shadow active:scale-[0.98]"
              >
                <span>Shop Auto Parts</span>
                <span aria-hidden="true">→</span>
              </Link>
              <Link
                href="/#categories"
                className="inline-flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-6 py-3 text-xs font-extrabold text-neutral-800 transition-all duration-200 hover:border-neutral-950 hover:bg-neutral-50 active:scale-[0.98]"
              >
                Browse Popular Categories
              </Link>
            </div>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            {/* The left side transitions from cart editing to checkout details. */}
            <div className={`space-y-6 ${checkoutComplete ? 'lg:col-span-12' : 'lg:col-span-8'}`}>
              <AnimatePresence mode="wait" initial={false}>
                {checkoutStarted ? (
                  <motion.div
                    key="checkout-details"
                    initial={reduceMotion ? false : { opacity: 0, x: -14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0, x: -10 }}
                    transition={{ duration: 0.32, ease: AUTOMOBILIC_EASE }}
                  >
                    <CheckoutPageClient
                      embedded
                      onBackToCart={() => setCheckoutStarted(false)}
                      onCartChange={setCart}
                      onCheckoutComplete={() => setCheckoutComplete(true)}
                      onSubmittingChange={setCheckoutSubmitting}
                    />
                  </motion.div>
                ) : (
                  <motion.div
                    key="cart-items"
                    initial={reduceMotion ? false : { opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0, x: 10 }}
                    transition={{ duration: 0.28, ease: AUTOMOBILIC_EASE }}
                    className="space-y-6"
                  >
              {/* Animated Cart Item Cards */}
              <AnimatePresence initial={false}>
                {items.map((item, idx) => {
                  const conditionBadge =
                    CONDITION_STYLES[item.condition] ?? CONDITION_STYLES.new;
                  const isItemBusy = busyPartId === item.partId;
                  const vehicleLabel =
                    item.year || item.make || item.model
                      ? `${item.year || ''} ${item.make || ''} ${item.model || ''}`.trim()
                      : null;

                  return (
                    <motion.article
                      layout={!reduceMotion}
                      key={item.partId}
                      initial={reduceMotion ? false : { opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={
                        reduceMotion
                          ? undefined
                          : { opacity: 0, scale: 0.96, height: 0, marginBottom: 0 }
                      }
                      transition={{
                        duration: 0.35,
                        delay: Math.min(idx * 0.05, 0.2),
                        ease: AUTOMOBILIC_EASE,
                      }}
                      className={`relative overflow-hidden rounded-2xl border bg-white p-5 shadow-sm transition-all duration-200 hover:shadow-md sm:p-6 ${
                        isItemBusy
                          ? 'border-[#eab308]/60 opacity-90'
                          : 'border-neutral-200/90 hover:border-neutral-300'
                      }`}
                    >
                      <AnimatePresence>
                        {isItemBusy && (
                          <motion.div
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            className="absolute right-4 top-4 z-10 inline-flex items-center gap-1.5 rounded-full bg-neutral-950/95 px-3 py-1 text-[10px] font-bold text-white shadow-md"
                          >
                            <IconSpinner className="h-3 w-3 text-[#facc15]" />
                            <span>Syncing...</span>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      <div className="flex flex-col gap-5 sm:flex-row">
                        {/* Part Thumbnail */}
                        <div className="group/thumb relative flex h-36 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100 sm:h-36 sm:w-40">
                          {item.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.image}
                              alt={item.part}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover/thumb:scale-105"
                            />
                          ) : (
                            <div className="text-center">
                              <span className="block text-2xl font-black tracking-tight text-neutral-400">
                                OEM
                              </span>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                                {item.partType || 'AUTO PART'}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Part Info & Quantity */}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0">
                              <h3 className="break-words text-base font-black tracking-tight text-neutral-900 sm:text-lg">
                                {item.part}
                              </h3>
                              <p className="mt-1 text-xs font-semibold text-neutral-700">
                                SKU: {item.sku}
                              </p>
                              {vehicleLabel && (
                                <p className="mt-1 text-xs font-semibold text-neutral-700">
                                  Fits: {vehicleLabel}
                                </p>
                              )}
                              <p className="mt-1 text-xs font-semibold text-neutral-700">
                                Condition: {conditionBadge.label}
                              </p>
                            </div>

                            <div className="shrink-0 text-left sm:text-right">
                              <AnimatedPrice
                                value={item.lineSubtotal}
                                className="block text-lg font-black text-[#8a6b00] sm:text-xl"
                              />
                              <span className="text-[11px] text-neutral-500">
                                ${item.price.toFixed(2)} each
                              </span>
                            </div>
                          </div>

                          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-3.5">
                            <div className="order-2 ml-auto flex items-center gap-2.5">
                              <span className="text-xs font-bold text-neutral-700">Quantity:</span>
                              <div className="inline-flex h-7 items-center overflow-hidden rounded-lg border border-neutral-200 bg-neutral-50">
                                <button
                                  type="button"
                                  disabled={isItemBusy}
                                  onClick={() => handleQuantityChange(item.partId, item.quantity - 1)}
                                  aria-label="Decrease quantity"
                                  className="h-7 w-7 text-sm font-black text-neutral-700 transition hover:bg-neutral-200 active:scale-95 disabled:opacity-50"
                                >
                                  −
                                </button>
                                <span className="min-w-[32px] text-center text-xs font-bold tabular-nums text-neutral-950">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  disabled={isItemBusy}
                                  onClick={() => handleQuantityChange(item.partId, item.quantity + 1)}
                                  aria-label="Increase quantity"
                                  className="h-7 w-7 text-sm font-black text-neutral-700 transition hover:bg-neutral-200 active:scale-95 disabled:opacity-50"
                                >
                                  +
                                </button>
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={isItemBusy}
                              onClick={() => handleRemoveItem(item.partId)}
                              className="order-1 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold text-neutral-500 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                            >
                              <IconTrash className="h-3.5 w-3.5" />
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>
                      </div>

                    </motion.article>
                  );
                })}
              </AnimatePresence>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Right 4 Columns: Sticky Order Summary */}
            {!checkoutComplete && <motion.aside
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.1, ease: AUTOMOBILIC_EASE }}
              className="space-y-5 lg:sticky lg:top-6 lg:-mt-24 lg:col-span-4"
            >
              <div className="overflow-hidden rounded-2xl border border-neutral-200/90 bg-white shadow-sm">
                <div className="border-b border-neutral-100 bg-neutral-50/70 px-5 py-4 sm:px-6">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-black tracking-tight text-neutral-900">
                      Order Summary
                    </h2>
                    {checkoutStarted && (
                      <button
                        type="button"
                        onClick={() => setCheckoutStarted(false)}
                        className="ml-auto text-[10px] font-extrabold text-[#8a6b00] hover:underline"
                      >
                        Edit Cart
                      </button>
                    )}
                    <span className="rounded-full bg-neutral-950 px-2.5 py-0.5 text-[10px] font-extrabold text-[#facc15]">
                      {summary.totalQuantity} {summary.totalQuantity === 1 ? 'item' : 'items'}
                    </span>
                  </div>

                </div>

                <div className="p-5 sm:p-6">


                  {checkoutStarted && (
                    <ul className={`mb-5 space-y-2.5 border-b border-neutral-100 pb-4 pr-1 ${items.length > 4 ? 'max-h-56 overflow-y-auto' : ''}`}>
                      {items.map((item) => (
                        <li key={item.partId} className="flex items-center gap-2.5">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-neutral-200 bg-neutral-50">
                            {item.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={item.image} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <span className="text-[10px] font-black text-neutral-400">OEM</span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-2 text-[11px] font-bold leading-snug text-neutral-900">
                              {item.part}
                            </p>
                            <p className="mt-0.5 text-[10px] text-neutral-500">Qty: {item.quantity}</p>
                          </div>
                          <span className="shrink-0 text-[11px] font-extrabold tabular-nums text-neutral-900">
                            ${item.lineSubtotal.toFixed(2)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Price Breakdown */}
                  <dl className={`${checkoutStarted ? '' : 'mt-5 border-t border-neutral-100 pt-4'} space-y-2.5 text-xs`}>
                    <div className="flex items-center justify-between text-neutral-600">
                      <dt>Parts Subtotal ({summary.totalQuantity} items)</dt>
                      <dd className="font-bold text-neutral-900">
                        <AnimatedPrice value={summary.partsSubtotal} />
                      </dd>
                    </div>
                    <div className="flex items-center justify-between text-neutral-600">
                      <dt>Core Deposit / Exchange Fee</dt>
                      <dd className="font-bold text-emerald-600">$0.00 (Waived)</dd>
                    </div>
                    <div className="flex items-center justify-between text-neutral-600">
                      <dt>Premium Labor Warranty</dt>
                      <dd className="font-bold text-neutral-900">
                        <AnimatedPrice value={summary.premiumLaborWarrantyCost} />
                      </dd>
                    </div>
                    <div className="flex items-center justify-between text-neutral-600">
                      <dt>Liftgate Delivery</dt>
                      <dd className="font-bold text-neutral-900">
                        <AnimatedPrice value={summary.liftgateCost} />
                      </dd>
                    </div>
                    <div className="flex items-center justify-between text-neutral-600">
                      <dt>Freight &amp; Handling</dt>
                      <dd className="font-bold text-neutral-900">
                        {summary.shippingCost === 0 ? (
                          <span className="text-emerald-600">FREE</span>
                        ) : (
                          <AnimatedPrice value={summary.shippingCost} />
                        )}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-5 space-y-5">
                      <div>
                        <label htmlFor="premium-labor-warranty" className="flex items-center justify-between gap-2 text-xs font-bold text-neutral-900">
                          <span>Premium Labor Warranty (Optional)</span>
                          <span className="rounded-full bg-red-50 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-red-600">Required</span>
                        </label>
                        <select
                          id="premium-labor-warranty"
                          required
                          value={premiumLaborWarranty === null ? '' : premiumLaborWarranty ? 'yes' : 'no'}
                          disabled={isUpdatingOptions}
                          onChange={(event) => handleAdditionalOptionChange('premiumLaborWarranty', event.target.value === 'yes')}
                          className="mt-2 h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 text-xs font-medium text-neutral-800 outline-none transition focus:border-[#eab308] focus:ring-2 focus:ring-yellow-100 disabled:opacity-60"
                        >
                          <option value="" disabled>— Please Select —</option>
                          <option value="no">No additional coverage ($0.00)</option>
                          <option value="yes">Yes, increase labor to $95.00/hr (+$249.00)</option>
                        </select>
                        <p className="mt-1.5 text-[11px] leading-relaxed text-neutral-500">
                          Increases covered labor reimbursement from $50/hr to $95/hr on approved warranty claims.
                        </p>
                      </div>
                      <div>
                        <label htmlFor="liftgate-required" className="flex items-center justify-between gap-2 text-xs font-bold text-neutral-900">
                          <span>Residential / Liftgate Delivery</span>
                          <span className="rounded-full bg-red-50 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-red-600">Required</span>
                        </label>
                        <select
                          id="liftgate-required"
                          required
                          value={liftgateRequired === null ? '' : liftgateRequired ? 'yes' : 'no'}
                          disabled={isUpdatingOptions}
                          onChange={(event) => handleAdditionalOptionChange('liftgateRequired', event.target.value === 'yes')}
                          className="mt-2 h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 text-xs font-medium text-neutral-800 outline-none transition focus:border-[#eab308] focus:ring-2 focus:ring-yellow-100 disabled:opacity-60"
                        >
                          <option value="" disabled>— Please Select —</option>
                          <option value="no">No, I have a lift or loading dock ($0.00)</option>
                          <option value="yes">Yes, I need a liftgate (+$99.00)</option>
                        </select>
                        <p className="mt-1.5 text-[11px] leading-relaxed text-neutral-500">
                          Liftgate service lowers the pallet to ground level for easy unloading.
                        </p>
                      </div>
                  </div>

                  <dl className="mt-4">
                    <div className="flex items-baseline justify-between border-t border-neutral-200 pt-3.5 text-base">
                      <dt className="font-black text-neutral-900">Estimated Total</dt>
                      <dd className="text-2xl font-black text-[#8a6b00]">
                        <AnimatedPrice value={summary.grandTotal} />
                      </dd>
                    </div>
                  </dl>

                  {/* Proceed to Checkout CTA */}
                  <motion.button
                    whileHover={reduceMotion ? undefined : { y: -1.5 }}
                    whileTap={reduceMotion ? undefined : { scale: 0.985 }}
                    type={checkoutStarted ? 'submit' : 'button'}
                    form={checkoutStarted ? 'embedded-checkout-form' : undefined}
                    disabled={isUpdatingOptions || checkoutSubmitting}
                    onClick={checkoutStarted ? undefined : handleProceedToCheckout}
                    className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#facc15] px-5 text-xs font-extrabold uppercase tracking-wide text-neutral-950 shadow-sm transition-colors duration-200 hover:bg-[#eab308] hover:shadow-md disabled:opacity-60"
                  >
                    {checkoutSubmitting && <IconSpinner className="h-4 w-4" />}
                    {checkoutStarted
                      ? checkoutSubmitting ? 'Processing Order...' : 'Continue to Payment'
                      : `Proceed to Checkout · $${summary.grandTotal.toFixed(2)}`}
                  </motion.button>

                  <p className="mt-2.5 text-center text-[11px] text-neutral-500">
                    Next: Shipping Address, Billing Address &amp; Card Payment
                  </p>
                </div>
              </div>

            </motion.aside>}
          </div>
        )}


      </div>
    </main>
  );
}
