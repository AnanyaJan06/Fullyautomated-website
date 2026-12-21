'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { cartService } from '@/services/cart.service';
import { authService } from '@/services/auth.service';
import { orderService } from '@/services/order.service';
import {
  AUTOMOBILIC_EASE,
  AnimatedPrice,
  FIELD_CLASS,
  IconCheck,
  IconPhone,
  IconReceipt,
  IconSearch,
  IconShield,
  IconSpinner,
  IconTrash,
  IconTruck,
  IconUser,
  OrderHeroBanner,
  SectionCard,
  TEXTAREA_CLASS,
} from '@/components/order/OrderCheckoutUI';
import type {
  AccountType,
  CartData,
  CartItem,
  CustomerInfo,
  OrderData,
  WarrantyPlanType,
} from '@/types';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

const WARRANTY_OPTIONS: {
  id: WarrantyPlanType;
  title: string;
  subtitle: string;
  price: number;
}[] = [
  {
    id: 'standard',
    title: 'Standard Powertrain Warranty',
    subtitle: 'Baseline coverage against manufacturing & internal component defects',
    price: 0,
  },
  {
    id: 'extended_3yr',
    title: '3-Year / 50,000-Mile Extended',
    subtitle: 'Includes seal, gasket & internal assembly replacement coverage',
    price: 89,
  },
  {
    id: 'lifetime_pro',
    title: 'Pro Nationwide Replacement',
    subtitle: 'Priority overnight replacement + labor reimbursement allowance',
    price: 149,
  },
];

const ACCOUNT_PROFILE_OPTIONS: {
  id: AccountType;
  label: string;
  description: string;
}[] = [
  {
    id: 'enthusiast',
    label: 'DIY / Enthusiast',
    description: 'Personal vehicle & home garage',
  },
  {
    id: 'mechanic_shop',
    label: 'Repair Shop / Mechanic',
    description: 'Commercial bay or shop order',
  },
  {
    id: 'fleet',
    label: 'Fleet / Commercial',
    description: 'Multi-vehicle business account',
  },
];

const ORDER_STATUS_STYLES: Record<OrderData['status'], string> = {
  confirmed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  processing: 'bg-yellow-50 text-[#8a6b00] border-yellow-200',
  shipped: 'bg-blue-50 text-blue-800 border-blue-200',
  delivered: 'bg-emerald-600 text-white border-emerald-600',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
};

const STATUS_PROGRESS: Record<OrderData['status'], number> = {
  confirmed: 1,
  processing: 2,
  shipped: 3,
  delivered: 4,
  cancelled: 0,
};

function splitFullName(fullName?: string): { firstName: string; lastName: string } {
  const cleaned = (fullName || '').trim();
  if (!cleaned) return { firstName: '', lastName: '' };
  const parts = cleaned.split(/\s+/);
  return {
    firstName: parts[0] || '',
    lastName: parts.slice(1).join(' '),
  };
}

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

export function OrderPageClient() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [cart, setCart] = useState<CartData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [busyPartId, setBusyPartId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [vinDrafts, setVinDrafts] = useState<Record<string, string>>({});
  const [savedVinPartId, setSavedVinPartId] = useState<string | null>(null);

  // Customer information fields
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    alternatePhone: '',
    companyName: '',
    accountType: 'enthusiast',
    orderNotes: '',
  });
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof CustomerInfo, string>>>({});
  const [isSavingCustomer, setIsSavingCustomer] = useState(false);
  const [customerSavedBanner, setCustomerSavedBanner] = useState(false);
  const [isProceeding, setIsProceeding] = useState(false);

  // Order tracking & recent orders
  const [recentOrders, setRecentOrders] = useState<OrderData[]>([]);
  const [trackOrderNumber, setTrackOrderNumber] = useState('');
  const [trackEmail, setTrackEmail] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<OrderData | null>(null);
  const [trackError, setTrackError] = useState('');
  const [isTracking, setIsTracking] = useState(false);

  useEffect(() => {
    const storedUser = authService.getStoredUser();
    const userNames = splitFullName(storedUser?.fullName);

    const hydrateCustomer = (freshCart: CartData | null) => {
      const saved = freshCart?.customerInfo;
      setCustomerInfo((prev) => ({
        firstName: saved?.firstName || prev.firstName || userNames.firstName || '',
        lastName: saved?.lastName || prev.lastName || userNames.lastName || '',
        email: saved?.email || prev.email || storedUser?.email || '',
        phone: saved?.phone || prev.phone || storedUser?.phone || '',
        alternatePhone: saved?.alternatePhone || prev.alternatePhone || '',
        companyName: saved?.companyName || prev.companyName || '',
        accountType:
          saved?.accountType || prev.accountType || storedUser?.accountType || 'enthusiast',
        orderNotes: saved?.orderNotes || prev.orderNotes || '',
      }));
    };

    const cached = cartService.getCachedCart();
    if (cached) {
      setCart(cached);
      hydrateCustomer(cached);
      const initialVins: Record<string, string> = {};
      cached.items.forEach((i) => {
        initialVins[i.partId] = i.vin || storedUser?.primaryVehicle?.vin || '';
      });
      setVinDrafts(initialVins);
    } else if (storedUser) {
      hydrateCustomer(null);
    }

    setIsLoading(true);
    cartService
      .getCart()
      .then((freshCart) => {
        setCart(freshCart);
        hydrateCustomer(freshCart);
        const initialVins: Record<string, string> = {};
        freshCart.items.forEach((i) => {
          initialVins[i.partId] = i.vin || storedUser?.primaryVehicle?.vin || '';
        });
        setVinDrafts(initialVins);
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

    orderService
      .listOrders()
      .then((orders) => {
        setRecentOrders(orders);
      })
      .catch(() => {
        // Ignore if offline
      });
  }, []);

  function updateCustomerField<K extends keyof CustomerInfo>(key: K, value: CustomerInfo[K]) {
    setCustomerInfo((prev) => ({ ...prev, [key]: value }));
    setCustomerSavedBanner(false);
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  }

  function validateCustomerForm(): boolean {
    const errors: Partial<Record<keyof CustomerInfo, string>> = {};
    if (!customerInfo.firstName.trim()) {
      errors.firstName = 'First name is required.';
    }
    if (!customerInfo.lastName.trim()) {
      errors.lastName = 'Last name is required.';
    }
    if (!customerInfo.email.trim() || !EMAIL_REGEX.test(customerInfo.email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }
    const phoneDigits = customerInfo.phone.replace(/\D/g, '');
    if (!customerInfo.phone.trim() || phoneDigits.length < 7) {
      errors.phone = 'Please enter a valid phone number.';
    }
    if (
      customerInfo.alternatePhone?.trim() &&
      customerInfo.alternatePhone.replace(/\D/g, '').length < 7
    ) {
      errors.alternatePhone = 'Alternate phone number appears invalid.';
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      const customerSection = document.getElementById('customer-information-section');
      customerSection?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    return true;
  }

  async function persistCustomerInfo(): Promise<boolean> {
    if (!validateCustomerForm()) return false;
    setErrorMsg('');
    const updated = await cartService.updateCustomerInfo({
      firstName: customerInfo.firstName.trim(),
      lastName: customerInfo.lastName.trim(),
      email: customerInfo.email.trim().toLowerCase(),
      phone: customerInfo.phone.trim(),
      alternatePhone: customerInfo.alternatePhone?.trim() || '',
      companyName: customerInfo.companyName?.trim() || '',
      accountType: customerInfo.accountType,
      orderNotes: customerInfo.orderNotes?.trim() || '',
    });
    setCart(updated);
    return true;
  }

  async function handleSaveCustomerDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSavingCustomer(true);
    try {
      const ok = await persistCustomerInfo();
      if (ok) {
        setCustomerSavedBanner(true);
        setTimeout(() => setCustomerSavedBanner(false), 3200);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to save customer information.'
      );
    } finally {
      setIsSavingCustomer(false);
    }
  }

  async function handleProceedToCheckout() {
    if (!cart || cart.items.length === 0) return;
    setIsProceeding(true);
    setErrorMsg('');
    try {
      const ok = await persistCustomerInfo();
      if (ok) {
        router.push('/checkout');
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to save customer details before checkout.'
      );
    } finally {
      setIsProceeding(false);
    }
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

  async function handleWarrantyChange(partId: string, warrantyPlan: WarrantyPlanType) {
    setBusyPartId(partId);
    setErrorMsg('');
    try {
      const updated = await cartService.updateItem(partId, { warrantyPlan });
      setCart(updated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update warranty selection.');
    } finally {
      setBusyPartId(null);
    }
  }

  async function handleSaveVin(partId: string) {
    const vinValue = (vinDrafts[partId] || '').trim().toUpperCase();
    setBusyPartId(partId);
    setErrorMsg('');
    try {
      const updated = await cartService.updateItem(partId, { vin: vinValue });
      setCart(updated);
      setSavedVinPartId(partId);
      setTimeout(() => {
        setSavedVinPartId((prev) => (prev === partId ? null : prev));
      }, 2500);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save VIN for fitment check.');
    } finally {
      setBusyPartId(null);
    }
  }

  async function handleShippingTypeChange(shippingType: 'commercial' | 'residential') {
    setErrorMsg('');
    try {
      const updated = await cartService.updateSettings({ shippingType });
      setCart(updated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update shipping method.');
    }
  }

  async function handleClearCart() {
    setErrorMsg('');
    try {
      const updated = await cartService.clearCart();
      setCart(updated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to clear cart.');
    }
  }

  async function handleTrackOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTrackError('');
    setTrackedOrder(null);
    if (!trackOrderNumber.trim() || !trackEmail.trim()) {
      setTrackError('Please enter both your order number and email address.');
      return;
    }

    setIsTracking(true);
    try {
      const order = await orderService.trackOrder(trackOrderNumber, trackEmail);
      setTrackedOrder(order);
    } catch (err) {
      setTrackError(
        err instanceof Error ? err.message : 'Unable to locate an order with those details.'
      );
    } finally {
      setIsTracking(false);
    }
  }

  const items = cart?.items || [];
  const summary = cart?.summary || {
    totalQuantity: 0,
    partsSubtotal: 0,
    warrantyTotal: 0,
    coreChargeTotal: 0,
    shippingCost: 0,
    grandTotal: 0,
  };

  const filledRequiredCount = [
    Boolean(customerInfo.firstName.trim()),
    Boolean(customerInfo.lastName.trim()),
    EMAIL_REGEX.test(customerInfo.email.trim()),
    customerInfo.phone.replace(/\D/g, '').length >= 7,
  ].filter(Boolean).length;

  const customerInfoReady = filledRequiredCount === 4;

  return (
    <main className="min-h-screen bg-neutral-50 pb-20">
      <OrderHeroBanner
        badge="Automobilic Parts Order"
        title="Order Details & Shopping Cart"
        subtitle="Review your parts, verify VIN fitment and warranty protection, and provide your customer information before checkout."
        currentStep={2}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Shop', href: '/parts' },
          { label: 'Order Details' },
        ]}
        showGuarantees
      />

      <div className="mx-auto mt-8 max-w-[1440px] px-4 sm:px-6 lg:px-8">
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
        ) : items.length === 0 ? (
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
            {/* Left 8 Columns: Cart Items + Customer Information Section */}
            <div className="space-y-6 lg:col-span-8">
              {/* Items Summary Bar */}
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: AUTOMOBILIC_EASE }}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200/90 bg-white px-5 py-4 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-7 min-w-[28px] items-center justify-center rounded-lg bg-neutral-950 px-2 text-xs font-black tabular-nums text-[#facc15]">
                    {summary.totalQuantity}
                  </span>
                  <div>
                    <h2 className="text-sm font-extrabold text-neutral-900">
                      Selected Parts ({items.length}{' '}
                      {items.length === 1 ? 'line item' : 'line items'})
                    </h2>
                    <p className="text-[11px] text-neutral-500">
                      Adjust quantities, lock your 17-digit VIN, and select warranty coverage
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <Link
                    href="/parts"
                    className="inline-flex items-center gap-1 rounded-lg bg-yellow-50 px-3 py-1.5 text-xs font-extrabold text-[#8a6b00] ring-1 ring-inset ring-yellow-200 transition hover:bg-[#facc15] hover:text-neutral-950"
                  >
                    + Add Another Part
                  </Link>
                  <button
                    type="button"
                    onClick={handleClearCart}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-500 transition hover:text-red-600"
                  >
                    <IconTrash className="h-3.5 w-3.5" />
                    <span>Clear Cart</span>
                  </button>
                </div>
              </motion.div>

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
                          <span
                            className={`absolute left-2 top-2 rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider shadow-sm ${conditionBadge.className}`}
                          >
                            {conditionBadge.label}
                          </span>
                        </div>

                        {/* Part Info & Quantity */}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                                <span className="rounded bg-neutral-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-neutral-600">
                                  SKU: {item.sku}
                                </span>
                                {vehicleLabel && (
                                  <span className="inline-flex items-center gap-1 rounded-md bg-neutral-950 px-2.5 py-0.5 text-[11px] font-bold text-white">
                                    <span className="text-[#facc15]">Fits:</span>
                                    <span>{vehicleLabel}</span>
                                  </span>
                                )}
                                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                                  <IconCheck className="h-3 w-3" />
                                  Core Waived ($0)
                                </span>
                              </div>

                              <h3 className="mt-2 break-words text-base font-black tracking-tight text-neutral-900 sm:text-lg">
                                {item.part}
                              </h3>
                            </div>

                            <div className="shrink-0 text-left sm:text-right">
                              <AnimatedPrice
                                value={item.lineSubtotal}
                                className="block text-lg font-black text-[#8a6b00] sm:text-xl"
                              />
                              <span className="text-[11px] text-neutral-500">
                                ${item.price.toFixed(2)} each
                                {item.warrantyPrice > 0
                                  ? ` + $${item.warrantyPrice.toFixed(2)} warranty`
                                  : ''}
                              </span>
                            </div>
                          </div>

                          {item.description && (
                            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-neutral-500">
                              {item.description}
                            </p>
                          )}

                          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-3.5">
                            <div className="flex items-center gap-2.5">
                              <span className="text-xs font-bold text-neutral-700">Quantity:</span>
                              <div className="inline-flex items-center overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50 shadow-inner">
                                <button
                                  type="button"
                                  disabled={isItemBusy}
                                  onClick={() => handleQuantityChange(item.partId, item.quantity - 1)}
                                  aria-label="Decrease quantity"
                                  className="h-8 w-8 text-sm font-black text-neutral-700 transition hover:bg-neutral-200 active:scale-95 disabled:opacity-50"
                                >
                                  −
                                </button>
                                <span className="min-w-[36px] text-center text-xs font-extrabold tabular-nums text-neutral-950">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  disabled={isItemBusy}
                                  onClick={() => handleQuantityChange(item.partId, item.quantity + 1)}
                                  aria-label="Increase quantity"
                                  className="h-8 w-8 text-sm font-black text-neutral-700 transition hover:bg-neutral-200 active:scale-95 disabled:opacity-50"
                                >
                                  +
                                </button>
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={isItemBusy}
                              onClick={() => handleRemoveItem(item.partId)}
                              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold text-neutral-500 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                            >
                              <IconTrash className="h-3.5 w-3.5" />
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* VIN Fitment Verification Box */}
                      <div className="mt-5 rounded-xl border border-neutral-200/80 bg-neutral-50/80 p-4">
                        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                          <div className="flex items-start gap-2.5">
                            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-yellow-100 text-[#8a6b00]">
                              <IconShield className="h-3.5 w-3.5" />
                            </span>
                            <div>
                              <span className="text-xs font-extrabold text-neutral-900">
                                Vehicle Fitment VIN Check
                              </span>
                              <p className="text-[11px] text-neutral-500">
                                Add your 17-digit VIN so our ASE specialists confirm exact compatibility before dispatch.
                              </p>
                            </div>
                          </div>
                          <AnimatePresence>
                            {item.vin && (
                              <motion.span
                                initial={reduceMotion ? false : { opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={reduceMotion ? undefined : { opacity: 0, scale: 0.9 }}
                                className="inline-flex max-w-full shrink-0 items-center gap-1 break-all rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-extrabold text-emerald-800"
                              >
                                <IconCheck className="h-3 w-3 shrink-0" />
                                VIN: {item.vin}
                              </motion.span>
                            )}
                          </AnimatePresence>
                        </div>

                        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                          <input
                            type="text"
                            maxLength={17}
                            value={vinDrafts[item.partId] ?? ''}
                            onChange={(e) =>
                              setVinDrafts((prev) => ({
                                ...prev,
                                [item.partId]: e.target.value.toUpperCase(),
                              }))
                            }
                            placeholder="Enter 17-Digit VIN (e.g. WBS33AY05RFL12345)"
                            className="h-10 flex-1 rounded-xl border border-neutral-300 bg-white px-3.5 font-mono text-xs uppercase text-neutral-900 outline-none transition focus:border-[#a88100] focus:ring-4 focus:ring-[#facc15]/20"
                          />
                          <button
                            type="button"
                            disabled={isItemBusy}
                            onClick={() => handleSaveVin(item.partId)}
                            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-neutral-950 px-4 text-xs font-extrabold text-white transition-all duration-200 hover:bg-[#eab308] hover:text-neutral-950 active:scale-[0.98] disabled:opacity-50"
                          >
                            {isItemBusy && <IconSpinner className="h-3.5 w-3.5" />}
                            {savedVinPartId === item.partId ? (
                              <>
                                <IconCheck className="h-3.5 w-3.5" />
                                <span>VIN Saved</span>
                              </>
                            ) : (
                              <span>Verify &amp; Save VIN</span>
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Warranty Coverage Selector */}
                      <div className="mt-4">
                        <span className="block text-xs font-extrabold text-neutral-900">
                          Protection &amp; Warranty Coverage
                        </span>
                        <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                          {WARRANTY_OPTIONS.map((option) => {
                            const isSelected = item.warrantyPlan === option.id;
                            return (
                              <motion.button
                                whileHover={reduceMotion ? undefined : { y: -2 }}
                                whileTap={reduceMotion ? undefined : { scale: 0.99 }}
                                key={option.id}
                                type="button"
                                disabled={isItemBusy}
                                onClick={() => handleWarrantyChange(item.partId, option.id)}
                                className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition-all duration-200 ${
                                  isSelected
                                    ? 'border-[#eab308] bg-yellow-50/75 shadow-sm ring-2 ring-[#facc15]/30'
                                    : 'border-neutral-200 bg-white hover:border-neutral-300 hover:bg-neutral-50/60'
                                }`}
                              >
                                <div>
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="text-xs font-black text-neutral-950">
                                      {option.price === 0 ? 'INCLUDED' : `+$${option.price}.00`}
                                    </span>
                                    {isSelected && (
                                      <span className="inline-flex items-center gap-0.5 rounded-md bg-[#facc15] px-1.5 py-0.5 text-[9px] font-black uppercase text-neutral-950">
                                        <IconCheck className="h-2.5 w-2.5" /> Selected
                                      </span>
                                    )}
                                  </div>
                                  <p className="mt-1.5 text-xs font-extrabold text-neutral-900">
                                    {option.title}
                                  </p>
                                </div>
                                <p className="mt-1.5 text-[11px] leading-snug text-neutral-500">
                                  {option.subtitle}
                                </p>
                              </motion.button>
                            );
                          })}
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </AnimatePresence>

              {/* Customer Information Section */}
              <SectionCard
                id="customer-information-section"
                headingId="customer-info-heading"
                stepNumber="01"
                badge="Customer Details"
                title="Customer Information"
                subtitle="Enter your contact details for order confirmation, VIN fitment updates, and freight scheduling."
                icon={<IconUser className="h-5 w-5" />}
                isComplete={customerInfoReady}
                delay={0.08}
              >
                <AnimatePresence>
                  {customerSavedBanner && (
                    <motion.div
                      role="status"
                      initial={reduceMotion ? false : { opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={reduceMotion ? undefined : { opacity: 0, height: 0 }}
                      className="mb-4 overflow-hidden"
                    >
                      <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
                        <IconCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                        <span>
                          Customer information saved to your order. You can now proceed to checkout.
                        </span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <form onSubmit={handleSaveCustomerDetails} noValidate className="space-y-5">
                  {/* Account / Buyer Profile */}
                  <div>
                    <span className="block text-xs font-bold text-neutral-700">
                      Customer Profile <span className="text-[#8a6b00]">*</span>
                    </span>
                    <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      {ACCOUNT_PROFILE_OPTIONS.map((profile) => {
                        const active = customerInfo.accountType === profile.id;
                        return (
                          <motion.button
                            whileHover={reduceMotion ? undefined : { y: -1.5 }}
                            whileTap={reduceMotion ? undefined : { scale: 0.99 }}
                            key={profile.id}
                            type="button"
                            onClick={() => updateCustomerField('accountType', profile.id)}
                            className={`rounded-xl border p-3.5 text-left transition-all ${
                              active
                                ? 'border-[#eab308] bg-yellow-50/75 shadow-sm ring-2 ring-[#facc15]/30'
                                : 'border-neutral-200 bg-neutral-50/60 hover:border-neutral-300 hover:bg-white'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-neutral-900">
                                {profile.label}
                              </span>
                              <span
                                className={`flex h-4 w-4 items-center justify-center rounded-full border transition ${
                                  active
                                    ? 'border-[#eab308] bg-[#facc15] text-neutral-950'
                                    : 'border-neutral-300 bg-white'
                                }`}
                              >
                                {active && <IconCheck className="h-2.5 w-2.5" />}
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] text-neutral-500">
                              {profile.description}
                            </p>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>

                  {/* First Name & Last Name */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="order-first-name"
                        className="block text-xs font-bold text-neutral-700"
                      >
                        First Name <span className="text-[#8a6b00]">*</span>
                      </label>
                      <input
                        id="order-first-name"
                        name="firstName"
                        type="text"
                        required
                        autoComplete="given-name"
                        value={customerInfo.firstName}
                        onChange={(e) => updateCustomerField('firstName', e.target.value)}
                        placeholder="Alex"
                        className={`${FIELD_CLASS} ${
                          fieldErrors.firstName ? 'border-red-400 focus:border-red-500 focus:ring-red-200' : ''
                        }`}
                      />
                      {fieldErrors.firstName && (
                        <p className="mt-1 text-[11px] font-semibold text-red-600">
                          {fieldErrors.firstName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="order-last-name"
                        className="block text-xs font-bold text-neutral-700"
                      >
                        Last Name <span className="text-[#8a6b00]">*</span>
                      </label>
                      <input
                        id="order-last-name"
                        name="lastName"
                        type="text"
                        required
                        autoComplete="family-name"
                        value={customerInfo.lastName}
                        onChange={(e) => updateCustomerField('lastName', e.target.value)}
                        placeholder="Mercer"
                        className={`${FIELD_CLASS} ${
                          fieldErrors.lastName ? 'border-red-400 focus:border-red-500 focus:ring-red-200' : ''
                        }`}
                      />
                      {fieldErrors.lastName && (
                        <p className="mt-1 text-[11px] font-semibold text-red-600">
                          {fieldErrors.lastName}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Email & Phone */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="order-email"
                        className="block text-xs font-bold text-neutral-700"
                      >
                        Email Address <span className="text-[#8a6b00]">*</span>
                      </label>
                      <input
                        id="order-email"
                        name="email"
                        type="email"
                        required
                        autoComplete="email"
                        value={customerInfo.email}
                        onChange={(e) => updateCustomerField('email', e.target.value)}
                        placeholder="alex.mercer@example.com"
                        className={`${FIELD_CLASS} ${
                          fieldErrors.email ? 'border-red-400 focus:border-red-500 focus:ring-red-200' : ''
                        }`}
                      />
                      {fieldErrors.email && (
                        <p className="mt-1 text-[11px] font-semibold text-red-600">
                          {fieldErrors.email}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="order-phone"
                        className="block text-xs font-bold text-neutral-700"
                      >
                        Phone Number <span className="text-[#8a6b00]">*</span>
                      </label>
                      <input
                        id="order-phone"
                        name="phone"
                        type="tel"
                        required
                        autoComplete="tel"
                        value={customerInfo.phone}
                        onChange={(e) => updateCustomerField('phone', e.target.value)}
                        placeholder="(800) 555-0199"
                        className={`${FIELD_CLASS} ${
                          fieldErrors.phone ? 'border-red-400 focus:border-red-500 focus:ring-red-200' : ''
                        }`}
                      />
                      {fieldErrors.phone && (
                        <p className="mt-1 text-[11px] font-semibold text-red-600">
                          {fieldErrors.phone}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Alternate Phone & Company / Shop Name */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="order-alt-phone"
                        className="block text-xs font-bold text-neutral-700"
                      >
                        Alternate Phone{' '}
                        <span className="font-normal text-neutral-400">(Optional)</span>
                      </label>
                      <input
                        id="order-alt-phone"
                        name="alternatePhone"
                        type="tel"
                        value={customerInfo.alternatePhone || ''}
                        onChange={(e) => updateCustomerField('alternatePhone', e.target.value)}
                        placeholder="Secondary contact or shop line"
                        className={`${FIELD_CLASS} ${
                          fieldErrors.alternatePhone
                            ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                            : ''
                        }`}
                      />
                      {fieldErrors.alternatePhone && (
                        <p className="mt-1 text-[11px] font-semibold text-red-600">
                          {fieldErrors.alternatePhone}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="order-company"
                        className="block text-xs font-bold text-neutral-700"
                      >
                        Company / Repair Shop Name{' '}
                        <span className="font-normal text-neutral-400">
                          {cart?.shippingType === 'commercial' ? '(Recommended)' : '(Optional)'}
                        </span>
                      </label>
                      <input
                        id="order-company"
                        name="companyName"
                        type="text"
                        autoComplete="organization"
                        value={customerInfo.companyName || ''}
                        onChange={(e) => updateCustomerField('companyName', e.target.value)}
                        placeholder="e.g. Mercer Performance Auto Repair"
                        className={FIELD_CLASS}
                      />
                    </div>
                  </div>

                  {/* Order Notes */}
                  <div>
                    <label
                      htmlFor="order-notes"
                      className="block text-xs font-bold text-neutral-700"
                    >
                      Order &amp; Fitment Notes{' '}
                      <span className="font-normal text-neutral-400">(Optional)</span>
                    </label>
                    <textarea
                      id="order-notes"
                      name="orderNotes"
                      rows={3}
                      value={customerInfo.orderNotes || ''}
                      onChange={(e) => updateCustomerField('orderNotes', e.target.value)}
                      placeholder="Include engine casting code, drivetrain (AWD/RWD/FWD), liftgate requirements, or preferred delivery hours..."
                      className={TEXTAREA_CLASS}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-4">
                    <p className="text-[11px] text-neutral-500">
                      Fields marked with <span className="font-bold text-[#8a6b00]">*</span> are required before checkout.
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="submit"
                        disabled={isSavingCustomer}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 text-xs font-extrabold text-neutral-900 transition hover:border-neutral-950 hover:bg-neutral-50 active:scale-[0.98] disabled:opacity-60"
                      >
                        {isSavingCustomer && <IconSpinner className="h-3.5 w-3.5" />}
                        {isSavingCustomer ? 'Saving...' : 'Save Customer Details'}
                      </button>
                      <motion.button
                        whileHover={reduceMotion ? undefined : { y: -1 }}
                        whileTap={reduceMotion ? undefined : { scale: 0.98 }}
                        type="button"
                        disabled={isProceeding}
                        onClick={handleProceedToCheckout}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#facc15] px-5 text-xs font-extrabold text-neutral-950 shadow-sm transition hover:bg-[#eab308] hover:shadow disabled:opacity-60"
                      >
                        {isProceeding && <IconSpinner className="h-3.5 w-3.5 text-neutral-950" />}
                        <span>{isProceeding ? 'Continuing...' : 'Continue to Checkout →'}</span>
                      </motion.button>
                    </div>
                  </div>
                </form>
              </SectionCard>
            </div>

            {/* Right 4 Columns: Sticky Order Summary */}
            <motion.aside
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.1, ease: AUTOMOBILIC_EASE }}
              className="space-y-5 lg:sticky lg:top-6 lg:col-span-4"
            >
              <div className="overflow-hidden rounded-2xl border border-neutral-200/90 bg-white shadow-sm">
                <div className="border-b border-neutral-100 bg-neutral-50/70 px-5 py-4 sm:px-6">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-black tracking-tight text-neutral-900">
                      Order Summary
                    </h2>
                    <span className="rounded-full bg-neutral-950 px-2.5 py-0.5 text-[10px] font-extrabold text-[#facc15]">
                      {summary.totalQuantity} {summary.totalQuantity === 1 ? 'item' : 'items'}
                    </span>
                  </div>

                  {/* Customer Info Completion Progress Bar */}
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-neutral-600">Order Details Readiness</span>
                      <span
                        className={
                          customerInfoReady ? 'text-emerald-700' : 'text-[#8a6b00]'
                        }
                      >
                        {filledRequiredCount} of 4 fields
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-neutral-200">
                      <motion.div
                        initial={false}
                        animate={{ width: `${(filledRequiredCount / 4) * 100}%` }}
                        transition={{ duration: 0.35, ease: AUTOMOBILIC_EASE }}
                        className={`h-full rounded-full ${
                          customerInfoReady
                            ? 'bg-emerald-500'
                            : 'bg-gradient-to-r from-[#facc15] to-[#eab308]'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                <div className="p-5 sm:p-6">
                  {/* Freight Delivery Type Selector */}
                  <div>
                    <span className="flex items-center gap-1.5 text-xs font-extrabold text-neutral-800">
                      <IconTruck className="h-4 w-4 text-[#8a6b00]" />
                      Delivery Destination
                    </span>
                    <div className="mt-2.5 space-y-2">
                      <label
                        className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3.5 text-xs transition-all ${
                          cart?.shippingType !== 'residential'
                            ? 'border-[#eab308] bg-yellow-50/70 ring-2 ring-[#facc15]/25'
                            : 'border-neutral-200 bg-neutral-50/70 hover:border-neutral-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name="shippingType"
                          checked={cart?.shippingType !== 'residential'}
                          onChange={() => handleShippingTypeChange('commercial')}
                          className="mt-0.5 accent-[#eab308]"
                        />
                        <div className="flex-1">
                          <div className="flex items-center justify-between font-extrabold text-neutral-900">
                            <span>Commercial / Repair Shop</span>
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-black text-emerald-700">
                              FREE
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-neutral-500">
                            Direct dock or repair shop delivery (forklift / bay access)
                          </p>
                        </div>
                      </label>

                      <label
                        className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3.5 text-xs transition-all ${
                          cart?.shippingType === 'residential'
                            ? 'border-[#eab308] bg-yellow-50/70 ring-2 ring-[#facc15]/25'
                            : 'border-neutral-200 bg-neutral-50/70 hover:border-neutral-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name="shippingType"
                          checked={cart?.shippingType === 'residential'}
                          onChange={() => handleShippingTypeChange('residential')}
                          className="mt-0.5 accent-[#eab308]"
                        />
                        <div className="flex-1">
                          <div className="flex items-center justify-between font-extrabold text-neutral-900">
                            <span>Residential + Liftgate</span>
                            <span className="tabular-nums">$49.00</span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-neutral-500">
                            Home garage delivery with hydraulic liftgate unloading
                          </p>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Price Breakdown */}
                  <dl className="mt-5 space-y-2.5 border-t border-neutral-100 pt-4 text-xs">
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
                      <dt>Protection &amp; Warranty</dt>
                      <dd className="font-bold text-neutral-900">
                        <AnimatedPrice value={summary.warrantyTotal} />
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

                    <div className="flex items-baseline justify-between border-t border-neutral-200 pt-3.5 text-base">
                      <dt className="font-black text-neutral-900">Estimated Total</dt>
                      <dd className="text-2xl font-black text-[#8a6b00]">
                        <AnimatedPrice value={summary.grandTotal} />
                      </dd>
                    </div>
                  </dl>

                  {/* Customer Readiness Card */}
                  <div
                    className={`mt-4 rounded-xl border p-3.5 text-xs transition-colors ${
                      customerInfoReady
                        ? 'border-emerald-200 bg-emerald-50/60'
                        : 'border-neutral-200 bg-neutral-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-neutral-800">Customer Contact</span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                          customerInfoReady
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-yellow-100 text-[#8a6b00]'
                        }`}
                      >
                        {customerInfoReady && <IconCheck className="h-3 w-3" />}
                        {customerInfoReady ? 'Verified' : 'Required'}
                      </span>
                    </div>
                    {customerInfoReady ? (
                      <div className="mt-2 space-y-0.5 text-[11px] text-neutral-600">
                        <p className="font-bold text-neutral-900">
                          {customerInfo.firstName} {customerInfo.lastName}
                        </p>
                        <p className="truncate">{customerInfo.email}</p>
                        <p>{customerInfo.phone}</p>
                      </div>
                    ) : (
                      <p className="mt-1.5 text-[11px] leading-relaxed text-neutral-500">
                        Complete First Name, Last Name, Email, and Phone in Section 01 to continue to Shipping &amp; Billing.
                      </p>
                    )}
                  </div>

                  {/* Proceed to Checkout CTA */}
                  <motion.button
                    whileHover={reduceMotion ? undefined : { y: -1.5 }}
                    whileTap={reduceMotion ? undefined : { scale: 0.985 }}
                    type="button"
                    disabled={isProceeding}
                    onClick={handleProceedToCheckout}
                    className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#facc15] px-5 text-xs font-extrabold uppercase tracking-wide text-neutral-950 shadow-sm transition-colors duration-200 hover:bg-[#eab308] hover:shadow-md disabled:opacity-60"
                  >
                    {isProceeding && <IconSpinner className="h-4 w-4 text-neutral-950" />}
                    {isProceeding
                      ? 'Saving Details & Opening Checkout...'
                      : `Proceed to Checkout • $${summary.grandTotal.toFixed(2)}`}
                  </motion.button>

                  <p className="mt-2.5 text-center text-[11px] text-neutral-500">
                    Next: Shipping Address, Billing Address &amp; Card Payment
                  </p>
                </div>
              </div>

              {/* Specialist Assistance Box */}
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#161824] via-[#1c2033] to-neutral-950 p-5 text-white shadow-sm">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-[#facc15]/15 blur-2xl"
                />
                <div className="relative z-10">
                  <span className="inline-block rounded-md bg-[#facc15] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-neutral-950">
                    Powertrain Fitment Desk
                  </span>
                  <h3 className="mt-2.5 text-sm font-black">
                    Need VIN Verification or Freight Assistance?
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-neutral-300">
                    Our ASE drivetrain specialists verify transmission codes, engine casting numbers, and commercial shop delivery logistics.
                  </p>
                  <a
                    href="tel:+18001234567890"
                    className="mt-3.5 flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.07] px-3.5 py-2.5 text-xs transition hover:border-[#facc15]/40 hover:bg-white/10"
                  >
                    <span className="inline-flex items-center gap-2 text-neutral-300">
                      <IconPhone className="h-4 w-4 text-[#facc15]" />
                      Direct Specialist Line
                    </span>
                    <span className="font-extrabold text-[#facc15]">(800) 1234 5678 90</span>
                  </a>
                </div>
              </div>
            </motion.aside>
          </div>
        )}

        {/* Order Tracking & Recent Orders Section */}
        <motion.section
          aria-labelledby="order-tracking-heading"
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.45, ease: AUTOMOBILIC_EASE }}
          className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12"
        >
          {/* Live Order Lookup */}
          <div className="rounded-2xl border border-neutral-200/90 bg-white p-5 shadow-sm sm:p-7 lg:col-span-5">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-yellow-200 bg-yellow-50 text-[#8a6b00]">
                <IconSearch className="h-5 w-5" />
              </span>
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#8a6b00]">
                  Live Order Lookup
                </span>
                <h2
                  id="order-tracking-heading"
                  className="mt-0.5 text-lg font-black tracking-tight text-neutral-900"
                >
                  Track an Existing Order
                </h2>
                <p className="mt-0.5 text-xs text-neutral-500">
                  Enter your order number and checkout email to view real-time status.
                </p>
              </div>
            </div>

            <form onSubmit={handleTrackOrder} className="mt-5 space-y-3.5">
              <div>
                <label
                  htmlFor="track-order-number"
                  className="block text-xs font-bold text-neutral-700"
                >
                  Order Number
                </label>
                <input
                  id="track-order-number"
                  type="text"
                  value={trackOrderNumber}
                  onChange={(e) => setTrackOrderNumber(e.target.value.toUpperCase())}
                  placeholder="e.g. AUT-8F2A91"
                  className={`${FIELD_CLASS} font-mono uppercase`}
                />
              </div>
              <div>
                <label
                  htmlFor="track-order-email"
                  className="block text-xs font-bold text-neutral-700"
                >
                  Customer Email Address
                </label>
                <input
                  id="track-order-email"
                  type="email"
                  value={trackEmail}
                  onChange={(e) => setTrackEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={FIELD_CLASS}
                />
              </div>
              {trackError && (
                <p role="alert" className="text-xs font-semibold text-red-600">
                  {trackError}
                </p>
              )}
              <button
                type="submit"
                disabled={isTracking}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-neutral-950 px-5 text-xs font-extrabold text-white transition hover:bg-[#eab308] hover:text-neutral-950 active:scale-[0.99] disabled:opacity-60"
              >
                {isTracking ? <IconSpinner className="h-4 w-4" /> : <IconSearch className="h-4 w-4" />}
                <span>{isTracking ? 'Searching Order...' : 'Track Order Status'}</span>
              </button>
            </form>

            <AnimatePresence>
              {trackedOrder && (
                <motion.div
                  initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: 10 }}
                  transition={{ duration: 0.28, ease: AUTOMOBILIC_EASE }}
                  className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-sm font-black text-neutral-950">
                      #{trackedOrder.orderNumber}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                          ORDER_STATUS_STYLES[trackedOrder.status]
                        }`}
                      >
                        {trackedOrder.status}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                          trackedOrder.paymentStatus === 'paid'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-yellow-100 text-[#8a6b00]'
                        }`}
                      >
                        {trackedOrder.paymentStatus || 'pending'}
                      </span>
                    </div>
                  </div>

                  {/* Mini Status Timeline */}
                  {trackedOrder.status !== 'cancelled' && (
                    <div className="mt-3 grid grid-cols-4 gap-1.5">
                      {(['Confirmed', 'Processing', 'Shipped', 'Delivered'] as const).map(
                        (stage, idx) => {
                          const reached = STATUS_PROGRESS[trackedOrder.status] >= idx + 1;
                          return (
                            <div key={stage}>
                              <div
                                className={`h-1.5 rounded-full ${
                                  reached ? 'bg-emerald-500' : 'bg-emerald-200/70'
                                }`}
                              />
                              <span
                                className={`mt-1 block text-[10px] font-bold ${
                                  reached ? 'text-emerald-900' : 'text-neutral-400'
                                }`}
                              >
                                {stage}
                              </span>
                            </div>
                          );
                        }
                      )}
                    </div>
                  )}

                  <p className="mt-3 font-bold text-neutral-900">
                    {trackedOrder.customer.firstName} {trackedOrder.customer.lastName}
                  </p>
                  <p className="mt-0.5 text-neutral-600">
                    Ships to: {trackedOrder.shippingAddress.addressLine1},{' '}
                    {trackedOrder.shippingAddress.city}, {trackedOrder.shippingAddress.state}{' '}
                    {trackedOrder.shippingAddress.postalCode},{' '}
                    {trackedOrder.shippingAddress.country}
                  </p>
                  <p className="mt-1.5 font-extrabold tabular-nums text-[#8a6b00]">
                    Total: ${trackedOrder.summary.grandTotal.toFixed(2)} •{' '}
                    {trackedOrder.summary.totalQuantity} item(s)
                  </p>
                  {trackedOrder.paymentMethod === 'paypal' &&
                    trackedOrder.paymentDetails?.paypalCaptureId && (
                      <p className="mt-1 font-mono text-[11px] font-bold text-emerald-800">
                        PayPal Txn: #{trackedOrder.paymentDetails.paypalCaptureId}
                      </p>
                    )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Recent Orders */}
          <div className="rounded-2xl border border-neutral-200/90 bg-white p-5 shadow-sm sm:p-7 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 pb-4">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-800">
                  <IconReceipt className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-lg font-black tracking-tight text-neutral-900">
                    Recent Orders
                  </h2>
                  <p className="text-xs text-neutral-500">
                    Orders placed from your account or current browser session.
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-neutral-100 px-3 py-1 text-[11px] font-extrabold text-neutral-700">
                {recentOrders.length} {recentOrders.length === 1 ? 'order' : 'orders'}
              </span>
            </div>

            {recentOrders.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-neutral-200 bg-neutral-50/70 p-8 text-center text-xs text-neutral-500">
                No recent orders found for this session yet. Complete checkout to view your order history and receipts here.
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {recentOrders.slice(0, 5).map((order, idx) => (
                  <motion.div
                    key={order.id}
                    initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: idx * 0.05, ease: AUTOMOBILIC_EASE }}
                    className="rounded-xl border border-neutral-200/90 bg-neutral-50/60 p-4 text-xs transition-all hover:-translate-y-0.5 hover:border-[#eab308]/60 hover:bg-white hover:shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-black text-neutral-950">
                          #{order.orderNumber}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                            ORDER_STATUS_STYLES[order.status]
                          }`}
                        >
                          {order.status}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                            order.paymentStatus === 'paid'
                              ? 'bg-emerald-600 text-white'
                              : 'bg-yellow-100 text-[#8a6b00]'
                          }`}
                        >
                          {order.paymentStatus || 'pending'}
                        </span>
                      </div>
                      <span className="text-sm font-black tabular-nums text-[#8a6b00]">
                        ${order.summary.grandTotal.toFixed(2)}
                      </span>
                    </div>
                    <div className="mt-2.5 grid grid-cols-1 gap-2 text-[11px] text-neutral-600 sm:grid-cols-2">
                      <div>
                        <span className="font-bold text-neutral-800">Customer:</span>{' '}
                        {order.customer.firstName} {order.customer.lastName} ({order.customer.email})
                      </div>
                      <div>
                        <span className="font-bold text-neutral-800">Shipping:</span>{' '}
                        {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
                        {order.shippingAddress.postalCode}
                      </div>
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200/70 pt-2 text-[11px] text-neutral-500">
                      <span>
                        {order.summary.totalQuantity} item(s) •{' '}
                        {order.shippingType === 'residential'
                          ? 'Residential + Liftgate'
                          : 'Commercial / Shop'}
                        {order.paymentMethod === 'paypal' && order.paymentDetails?.paypalCaptureId
                          ? ` • PayPal #${order.paymentDetails.paypalCaptureId}`
                          : order.paymentMethod === 'card' && order.paymentDetails?.cardLast4
                            ? ` • ${order.paymentDetails.cardBrand || 'Card'} •••• ${order.paymentDetails.cardLast4}`
                            : ''}
                      </span>
                      <span>{new Date(order.createdAt).toLocaleDateString()}</span>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </motion.section>
      </div>
    </main>
  );
}
