'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { cartService } from '@/services/cart.service';
import { authService } from '@/services/auth.service';
import { orderService } from '@/services/order.service';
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
    className: 'bg-amber-500 text-neutral-950',
  },
  used: {
    label: 'TESTED USED',
    className: 'bg-neutral-700 text-white',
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
    title: 'Standard Fitment & Powertrain Warranty',
    subtitle: 'Baseline coverage against manufacturing & internal component defects',
    price: 0,
  },
  {
    id: 'extended_3yr',
    title: '3-Year / 50,000-Mile Extended Protection',
    subtitle: 'Includes seal, gasket & internal assembly replacement coverage',
    price: 89,
  },
  {
    id: 'lifetime_pro',
    title: 'Pro No-Fault Nationwide Replacement Warranty',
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
  confirmed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  processing: 'bg-yellow-100 text-[#8a6b00] border-yellow-200',
  shipped: 'bg-blue-100 text-blue-800 border-blue-200',
  delivered: 'bg-emerald-600 text-white border-emerald-600',
  cancelled: 'bg-red-100 text-red-700 border-red-200',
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

function CartSpinner({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={`animate-spin ${className}`}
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
  );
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
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-4 shadow-sm sm:px-5">
          <div className="flex items-center gap-3">
            <div className="h-6 w-6 shrink-0 rounded-full skeleton-shimmer" />
            <div className="h-4 w-36 rounded skeleton-shimmer sm:w-56" />
          </div>
          <div className="h-4 w-24 rounded skeleton-shimmer sm:w-28" />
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
                <div className="h-8 w-36 rounded-lg skeleton-shimmer" />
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
          <div className="h-11 w-full rounded-xl skeleton-shimmer" />
        </div>
      </aside>
    </div>
  );
}

const INPUT_CLASS =
  'mt-1.5 h-10 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-xs text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-[#eab308] focus:ring-2 focus:ring-[#eab308]/20 sm:text-sm';

export function OrderPageClient() {
  const router = useRouter();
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
        setTimeout(() => setCustomerSavedBanner(false), 3000);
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

  const customerInfoReady =
    Boolean(customerInfo.firstName.trim()) &&
    Boolean(customerInfo.lastName.trim()) &&
    EMAIL_REGEX.test(customerInfo.email.trim()) &&
    customerInfo.phone.replace(/\D/g, '').length >= 7;

  return (
    <main className="min-h-screen bg-neutral-50 pb-16">
      {/* Top Banner & 3-Step Order Progress Header */}
      <div className="bg-neutral-950 text-white shadow-sm">
        <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-7 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-400"
          >
            <Link href="/" className="transition hover:text-white">
              Home
            </Link>
            <span>/</span>
            <Link href="/parts" className="transition hover:text-white">
              Shop
            </Link>
            <span>/</span>
            <span className="font-bold text-white">Order Details</span>
          </nav>

          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center lg:gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#facc15] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-neutral-950 sm:text-[11px]">
                Automobilic Parts Order
              </span>
              <h1 className="mt-2.5 text-2xl font-black tracking-tight sm:text-3xl lg:text-4xl">
                Order Details &amp; Shopping Cart
              </h1>
              <p className="mt-1 text-xs text-neutral-300 sm:text-sm">
                Review your parts, verify VIN fitment and warranty coverage, and provide your customer information before checkout.
              </p>
            </div>

            {/* 3-Step Progress Bar */}
            <div className="grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-white/5 p-3 text-xs sm:gap-4 sm:p-4">
              <div className="flex flex-col items-center gap-1.5 text-center sm:flex-row sm:gap-2.5 sm:text-left">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-xs font-black text-neutral-950">
                  ✓
                </span>
                <div className="min-w-0">
                  <span className="block text-[10px] font-bold uppercase text-emerald-400">
                    Step 1
                  </span>
                  <span className="block text-[11px] font-bold leading-tight text-white sm:text-xs">
                    Parts Selected
                  </span>
                </div>
              </div>

              <div className="flex flex-col items-center gap-1.5 text-center sm:flex-row sm:gap-2.5 sm:text-left">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#facc15] text-xs font-black text-neutral-950">
                  2
                </span>
                <div className="min-w-0">
                  <span className="block text-[10px] font-bold uppercase text-[#facc15]">
                    Step 2
                  </span>
                  <span className="block text-[11px] font-bold leading-tight text-white sm:text-xs">
                    Order &amp; Customer Info
                  </span>
                </div>
              </div>

              <div className="flex flex-col items-center gap-1.5 text-center opacity-75 sm:flex-row sm:gap-2.5 sm:text-left">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-neutral-500 text-xs font-black text-neutral-300">
                  3
                </span>
                <div className="min-w-0">
                  <span className="block text-[10px] font-bold uppercase text-neutral-400">
                    Step 3
                  </span>
                  <span className="block text-[11px] font-bold leading-tight text-neutral-200 sm:text-xs">
                    Checkout &amp; Dispatch
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Guarantees Strip */}
          <div className="mt-5 grid grid-cols-1 gap-3 border-t border-white/10 pt-4 text-xs sm:mt-6 sm:grid-cols-3">
            <div className="flex items-start gap-2.5 text-neutral-200 sm:items-center">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 font-bold text-emerald-400">
                ✓
              </span>
              <span>
                <strong className="text-white">No core deposit:</strong> No core charge is added to your order.
              </span>
            </div>
            <div className="flex items-start gap-2.5 text-neutral-200 sm:items-center">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-yellow-400/15 font-bold text-yellow-300">
                🛡️
              </span>
              <span>
                <strong className="text-white">VIN fitment check:</strong> Add your VIN so the part can be checked before dispatch.
              </span>
            </div>
            <div className="flex items-start gap-2.5 text-neutral-200 sm:items-center">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-yellow-400/15 font-bold text-yellow-300">
                🚚
              </span>
              <span>
                <strong className="text-white">Flexible delivery:</strong> Separate shipping &amp; billing addresses supported at checkout.
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-8 max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {errorMsg && (
          <div
            role="alert"
            className="animate-scale-in mb-6 flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800"
          >
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg('')}
              className="font-bold text-red-950 underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {isLoading && items.length === 0 ? (
          <CartLoadingSkeleton />
        ) : items.length === 0 ? (
          <div className="animate-fade-up rounded-2xl border border-neutral-200 bg-white p-10 text-center shadow-sm sm:p-14">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-yellow-50 text-neutral-950 ring-1 ring-inset ring-yellow-200">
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
            </div>
            <h2 className="mt-4 text-xl font-black text-neutral-900">Your order cart is empty</h2>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-neutral-500 sm:text-sm">
              Browse the catalog and add parts to review fitment, enter customer details, and continue to checkout.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/parts"
                className="inline-flex items-center gap-2 rounded-xl bg-[#facc15] px-6 py-3 text-xs font-extrabold text-neutral-950 transition-all duration-200 hover:bg-[#eab308] active:scale-[0.98]"
              >
                Shop Parts
              </Link>
              <Link
                href="/#categories"
                className="inline-flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-6 py-3 text-xs font-extrabold text-neutral-800 transition-all duration-200 hover:border-neutral-900 active:scale-[0.98]"
              >
                Browse Trending Catalog
              </Link>
            </div>
          </div>
        ) : (
          <div className="animate-fade-up grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            {/* Left 8 Columns: Cart Items + Customer Information Form */}
            <div className="space-y-6 lg:col-span-8">
              {/* Items Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-5 py-3.5 shadow-sm">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-neutral-900 text-xs font-black text-white">
                    {summary.totalQuantity}
                  </span>
                  <h2 className="text-sm font-extrabold text-neutral-900">
                    Items in Your Order ({items.length}{' '}
                    {items.length === 1 ? 'line item' : 'line items'})
                  </h2>
                </div>
                <div className="flex items-center gap-4">
                  <Link
                    href="/parts"
                    className="text-xs font-bold text-[#8a6b00] hover:underline"
                  >
                    + Add Another Part
                  </Link>
                  <button
                    type="button"
                    onClick={handleClearCart}
                    className="text-xs font-semibold text-neutral-500 transition hover:text-red-600"
                  >
                    Clear Cart
                  </button>
                </div>
              </div>

              {/* Cart Items */}
              {items.map((item, idx) => {
                const conditionBadge =
                  CONDITION_STYLES[item.condition] ?? CONDITION_STYLES.new;
                const isItemBusy = busyPartId === item.partId;
                const vehicleLabel =
                  item.year || item.make || item.model
                    ? `${item.year || ''} ${item.make || ''} ${item.model || ''}`.trim()
                    : null;

                return (
                  <article
                    key={item.partId}
                    style={{ animationDelay: `${idx * 60}ms` }}
                    className={`animate-fade-up relative rounded-2xl border bg-white p-5 shadow-sm transition-all duration-200 sm:p-6 ${
                      isItemBusy
                        ? 'border-neutral-300 opacity-85'
                        : 'border-neutral-200 hover:border-neutral-300'
                    }`}
                  >
                    {isItemBusy && (
                      <div className="animate-fade-in absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-neutral-900/90 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm">
                        <CartSpinner className="h-3 w-3 text-[#facc15]" />
                        <span>Updating...</span>
                      </div>
                    )}

                    <div className="flex flex-col gap-5 sm:flex-row">
                      <div className="relative flex h-36 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100 sm:h-36 sm:w-40">
                        {item.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.image}
                            alt={item.part}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="text-center">
                            <span className="block text-2xl font-black text-neutral-400">
                              OEM
                            </span>
                            <span className="text-[10px] font-bold uppercase text-neutral-400">
                              {item.partType || 'AUTO PART'}
                            </span>
                          </div>
                        )}
                        <span
                          className={`absolute left-2 top-2 rounded px-2 py-0.5 text-[10px] font-extrabold uppercase ${conditionBadge.className}`}
                        >
                          {conditionBadge.label}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                              <span className="font-mono text-[11px] font-semibold text-neutral-500">
                                SKU: {item.sku}
                              </span>
                              {vehicleLabel && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-neutral-900 px-2.5 py-0.5 text-[11px] font-bold text-white">
                                  <span>Fits:</span>
                                  <span>{vehicleLabel}</span>
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                                ✓ Core Deposit Waived ($0.00)
                              </span>
                            </div>

                            <h3 className="mt-1.5 break-words text-base font-black text-neutral-900">
                              {item.part}
                            </h3>
                          </div>

                          <div className="shrink-0 text-left sm:text-right">
                            <span className="block text-lg font-black tabular-nums text-[#8a6b00]">
                              ${item.lineSubtotal.toFixed(2)}
                            </span>
                            <span className="text-[11px] text-neutral-500">
                              ${item.price.toFixed(2)} each
                              {item.warrantyPrice > 0
                                ? ` + $${item.warrantyPrice.toFixed(2)} warranty`
                                : ''}
                            </span>
                          </div>
                        </div>

                        {item.description && (
                          <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">
                            {item.description}
                          </p>
                        )}

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-3">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-neutral-700">Quantity:</span>
                            <div className="inline-flex items-center rounded-lg border border-neutral-200 bg-neutral-50">
                              <button
                                type="button"
                                disabled={isItemBusy}
                                onClick={() => handleQuantityChange(item.partId, item.quantity - 1)}
                                aria-label="Decrease quantity"
                                className="h-8 w-8 text-sm font-black text-neutral-700 transition hover:bg-neutral-200 disabled:opacity-50"
                              >
                                −
                              </button>
                              <span className="min-w-[34px] text-center text-xs font-extrabold tabular-nums text-neutral-900">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                disabled={isItemBusy}
                                onClick={() => handleQuantityChange(item.partId, item.quantity + 1)}
                                aria-label="Increase quantity"
                                className="h-8 w-8 text-sm font-black text-neutral-700 transition hover:bg-neutral-200 disabled:opacity-50"
                              >
                                +
                              </button>
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={isItemBusy}
                            onClick={() => handleRemoveItem(item.partId)}
                            className="inline-flex items-center gap-1 text-xs font-bold text-neutral-500 transition hover:text-red-600 disabled:opacity-50"
                          >
                            <span>✕ Remove Part</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* VIN Fitment Verification Box */}
                    <div className="mt-5 rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                        <div>
                          <span className="text-xs font-extrabold text-neutral-900">
                            Vehicle fitment check
                          </span>
                          <p className="text-[11px] text-neutral-500">
                            Add your 17-digit VIN to help confirm this part fits your vehicle before shipping.
                          </p>
                        </div>
                        {item.vin && (
                          <span className="animate-scale-in inline-flex max-w-full shrink-0 items-center gap-1 break-all rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
                            ✓ VIN Saved: {item.vin}
                          </span>
                        )}
                      </div>

                      <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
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
                          className="h-9 flex-1 rounded-lg border border-neutral-300 bg-white px-3 font-mono text-xs uppercase text-neutral-900 outline-none transition-colors focus:border-[#eab308]"
                        />
                        <button
                          type="button"
                          disabled={isItemBusy}
                          onClick={() => handleSaveVin(item.partId)}
                          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-neutral-900 px-4 text-xs font-bold text-white transition-all duration-200 hover:bg-[#eab308] hover:text-neutral-950 active:scale-[0.98] disabled:opacity-50"
                        >
                          {isItemBusy && <CartSpinner className="h-3 w-3" />}
                          {savedVinPartId === item.partId ? '✓ VIN Saved' : 'Verify & Save VIN'}
                        </button>
                      </div>
                    </div>

                    {/* Protection & Warranty Plan Selector */}
                    <div className="mt-4">
                      <span className="block text-xs font-extrabold text-neutral-900">
                        Warranty coverage
                      </span>
                      <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                        {WARRANTY_OPTIONS.map((option) => {
                          const isSelected = item.warrantyPlan === option.id;
                          return (
                            <button
                              key={option.id}
                              type="button"
                              disabled={isItemBusy}
                              onClick={() => handleWarrantyChange(item.partId, option.id)}
                              className={`flex flex-col justify-between rounded-xl border p-3 text-left transition-all duration-200 ${
                                isSelected
                                  ? 'border-[#eab308] bg-yellow-50/60 ring-1 ring-[#eab308]'
                                  : 'border-neutral-200 bg-white hover:border-neutral-300'
                              }`}
                            >
                              <div>
                                <div className="flex items-center justify-between gap-1">
                                  <span className="text-xs font-extrabold text-neutral-900">
                                    {option.price === 0 ? 'INCLUDED' : `+$${option.price}.00`}
                                  </span>
                                  {isSelected && (
                                    <span className="rounded bg-[#facc15] px-1.5 py-0.5 text-[9px] font-black uppercase text-neutral-950">
                                      Selected
                                    </span>
                                  )}
                                </div>
                                <p className="mt-1 text-xs font-bold text-neutral-800">
                                  {option.title}
                                </p>
                              </div>
                              <p className="mt-1.5 text-[11px] leading-snug text-neutral-500">
                                {option.subtitle}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </article>
                );
              })}

              {/* Customer Information Section */}
              <section
                id="customer-information-section"
                aria-labelledby="customer-info-heading"
                className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-7"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-100 pb-4">
                  <div>
                    <span className="inline-flex items-center rounded-md bg-yellow-50 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#8a6b00] ring-1 ring-inset ring-yellow-200">
                      Step 2 • Customer Details
                    </span>
                    <h2
                      id="customer-info-heading"
                      className="mt-2 text-lg font-black text-neutral-900 sm:text-xl"
                    >
                      Customer Information
                    </h2>
                    <p className="mt-1 text-xs text-neutral-500">
                      Enter your contact details for order confirmation, VIN fitment updates, and freight dispatch scheduling.
                    </p>
                  </div>
                  {customerInfoReady && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-extrabold text-emerald-800">
                      ✓ Ready for Checkout
                    </span>
                  )}
                </div>

                {customerSavedBanner && (
                  <div
                    role="status"
                    className="animate-scale-in mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800"
                  >
                    ✓ Customer information saved to your order. You can now proceed to checkout.
                  </div>
                )}

                <form onSubmit={handleSaveCustomerDetails} noValidate className="mt-5 space-y-5">
                  {/* Account / Buyer Profile */}
                  <div>
                    <span className="block text-xs font-bold text-neutral-700">
                      Customer Profile <span className="text-[#8a6b00]">*</span>
                    </span>
                    <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      {ACCOUNT_PROFILE_OPTIONS.map((profile) => {
                        const active = customerInfo.accountType === profile.id;
                        return (
                          <button
                            key={profile.id}
                            type="button"
                            onClick={() => updateCustomerField('accountType', profile.id)}
                            className={`rounded-xl border p-3 text-left transition ${
                              active
                                ? 'border-[#eab308] bg-yellow-50/70 ring-1 ring-[#eab308]'
                                : 'border-neutral-200 bg-neutral-50/60 hover:border-neutral-300 hover:bg-white'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-neutral-900">
                                {profile.label}
                              </span>
                              {active && (
                                <span className="h-2.5 w-2.5 rounded-full bg-[#eab308]" />
                              )}
                            </div>
                            <p className="mt-0.5 text-[11px] text-neutral-500">
                              {profile.description}
                            </p>
                          </button>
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
                        className={`${INPUT_CLASS} ${
                          fieldErrors.firstName ? 'border-red-400 focus:border-red-500' : ''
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
                        className={`${INPUT_CLASS} ${
                          fieldErrors.lastName ? 'border-red-400 focus:border-red-500' : ''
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
                        className={`${INPUT_CLASS} ${
                          fieldErrors.email ? 'border-red-400 focus:border-red-500' : ''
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
                        className={`${INPUT_CLASS} ${
                          fieldErrors.phone ? 'border-red-400 focus:border-red-500' : ''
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
                        Alternate Phone <span className="font-normal text-neutral-400">(Optional)</span>
                      </label>
                      <input
                        id="order-alt-phone"
                        name="alternatePhone"
                        type="tel"
                        value={customerInfo.alternatePhone || ''}
                        onChange={(e) => updateCustomerField('alternatePhone', e.target.value)}
                        placeholder="Secondary contact or shop line"
                        className={`${INPUT_CLASS} ${
                          fieldErrors.alternatePhone ? 'border-red-400 focus:border-red-500' : ''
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
                        className={INPUT_CLASS}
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
                      className="mt-1.5 w-full rounded-xl border border-neutral-200 bg-white p-3.5 text-xs text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-[#eab308] focus:ring-2 focus:ring-[#eab308]/20 sm:text-sm"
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
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 text-xs font-extrabold text-neutral-900 transition hover:border-neutral-950 hover:bg-neutral-50 disabled:opacity-60"
                      >
                        {isSavingCustomer && <CartSpinner className="h-3.5 w-3.5" />}
                        {isSavingCustomer ? 'Saving...' : 'Save Customer Details'}
                      </button>
                      <button
                        type="button"
                        disabled={isProceeding}
                        onClick={handleProceedToCheckout}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#facc15] px-5 text-xs font-extrabold text-neutral-950 shadow-sm transition hover:bg-[#eab308] active:scale-[0.98] disabled:opacity-60"
                      >
                        {isProceeding && <CartSpinner className="h-3.5 w-3.5 text-neutral-950" />}
                        <span>{isProceeding ? 'Continuing...' : 'Continue to Checkout →'}</span>
                      </button>
                    </div>
                  </div>
                </form>
              </section>
            </div>

            {/* Right 4 Columns: Sticky Order Summary */}
            <aside className="space-y-5 lg:sticky lg:top-6 lg:col-span-4">
              <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-6">
                <h2 className="border-b border-neutral-100 pb-3 text-lg font-black text-neutral-900">
                  Order Summary
                </h2>

                {/* Freight Delivery Type Selector */}
                <div className="mt-4">
                  <span className="block text-xs font-extrabold text-neutral-800">
                    Delivery destination
                  </span>
                  <div className="mt-2 space-y-2">
                    <label
                      className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs transition ${
                        cart?.shippingType !== 'residential'
                          ? 'border-[#eab308] bg-yellow-50/60'
                          : 'border-neutral-200 bg-neutral-50'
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
                        <div className="flex items-center justify-between font-bold text-neutral-900">
                          <span>Commercial / Repair Shop</span>
                          <span className="text-emerald-600">FREE</span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-neutral-500">
                          Direct dock or auto repair shop delivery (forklift / bay access)
                        </p>
                      </div>
                    </label>

                    <label
                      className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs transition ${
                        cart?.shippingType === 'residential'
                          ? 'border-[#eab308] bg-yellow-50/60'
                          : 'border-neutral-200 bg-neutral-50'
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
                        <div className="flex items-center justify-between font-bold text-neutral-900">
                          <span>Residential + Liftgate</span>
                          <span>$49.00</span>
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
                    <dd className="font-bold tabular-nums text-neutral-900">
                      ${summary.partsSubtotal.toFixed(2)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between text-neutral-600">
                    <dt>Core Deposit / Exchange Fee</dt>
                    <dd className="font-bold text-emerald-600">$0.00 (Waived)</dd>
                  </div>
                  <div className="flex items-center justify-between text-neutral-600">
                    <dt>Protection &amp; Warranty Coverage</dt>
                    <dd className="font-bold tabular-nums text-neutral-900">
                      ${summary.warrantyTotal.toFixed(2)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between text-neutral-600">
                    <dt>Freight &amp; Handling</dt>
                    <dd className="font-bold tabular-nums text-neutral-900">
                      {summary.shippingCost === 0 ? (
                        <span className="text-emerald-600">FREE</span>
                      ) : (
                        `$${summary.shippingCost.toFixed(2)}`
                      )}
                    </dd>
                  </div>

                  <div className="flex items-baseline justify-between border-t border-neutral-200 pt-3 text-base">
                    <dt className="font-black text-neutral-900">Estimated Total</dt>
                    <dd className="text-xl font-black tabular-nums text-[#8a6b00]">
                      ${summary.grandTotal.toFixed(2)}
                    </dd>
                  </div>
                </dl>

                {/* Customer Readiness Summary */}
                <div className="mt-4 rounded-xl border border-neutral-200 bg-neutral-50 p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-neutral-800">Customer Details</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                        customerInfoReady
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-yellow-100 text-[#8a6b00]'
                      }`}
                    >
                      {customerInfoReady ? 'Complete' : 'Required'}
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
                    <p className="mt-1.5 text-[11px] text-neutral-500">
                      Complete your First Name, Last Name, Email, and Phone in the Customer Information form to continue to Shipping &amp; Billing.
                    </p>
                  )}
                </div>

                {/* Proceed to Checkout CTA */}
                <button
                  type="button"
                  disabled={isProceeding}
                  onClick={handleProceedToCheckout}
                  className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#facc15] px-5 text-xs font-extrabold uppercase tracking-wide text-neutral-950 shadow-sm transition-all duration-200 hover:bg-[#eab308] active:scale-[0.99] disabled:opacity-60"
                >
                  {isProceeding && <CartSpinner className="h-4 w-4 text-neutral-950" />}
                  {isProceeding
                    ? 'Saving Details & Opening Checkout...'
                    : `Proceed to Checkout • $${summary.grandTotal.toFixed(2)}`}
                </button>

                <p className="mt-2.5 text-center text-[11px] text-neutral-500">
                  Next step: Shipping Address, Billing Address &amp; Order Confirmation
                </p>
              </div>

              {/* Specialist Assistance Box */}
              <div className="rounded-2xl bg-neutral-950 p-5 text-white shadow-sm">
                <span className="inline-block rounded bg-[#facc15] px-2 py-0.5 text-[10px] font-black uppercase text-neutral-950">
                  Powertrain Fitment Desk
                </span>
                <h3 className="mt-2 text-sm font-black">
                  Need VIN Verification or Freight Assistance?
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-neutral-300">
                  Our drivetrain and OEM parts specialists verify transmission codes, engine casting numbers, and shop delivery logistics.
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/10 px-3.5 py-2.5 text-xs">
                  <span className="text-neutral-300">Direct Specialist Line:</span>
                  <a
                    href="tel:18005550199"
                    className="font-extrabold text-[#facc15] hover:underline"
                  >
                    1-800-555-0199
                  </a>
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* Order Tracking & Recent Orders Section */}
        <section
          aria-labelledby="order-tracking-heading"
          className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12"
        >
          <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-7 lg:col-span-5">
            <span className="inline-flex items-center rounded-md bg-yellow-50 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#8a6b00] ring-1 ring-inset ring-yellow-200">
              Live Order Lookup
            </span>
            <h2
              id="order-tracking-heading"
              className="mt-2 text-lg font-black text-neutral-900"
            >
              Track an Existing Order
            </h2>
            <p className="mt-1 text-xs text-neutral-500">
              Enter your Automobilic order number and the email address used during checkout.
            </p>

            <form onSubmit={handleTrackOrder} className="mt-4 space-y-3">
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
                  className={`${INPUT_CLASS} font-mono uppercase`}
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
                  className={INPUT_CLASS}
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
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-neutral-950 px-5 text-xs font-extrabold text-white transition hover:bg-[#eab308] hover:text-neutral-950 disabled:opacity-60"
              >
                {isTracking && <CartSpinner className="h-3.5 w-3.5" />}
                {isTracking ? 'Searching Order...' : 'Track Order'}
              </button>
            </form>

            {trackedOrder && (
              <div className="animate-scale-in mt-5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-sm font-black text-neutral-900">
                    #{trackedOrder.orderNumber}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                      ORDER_STATUS_STYLES[trackedOrder.status]
                    }`}
                  >
                    {trackedOrder.status}
                  </span>
                </div>
                <p className="mt-2 font-bold text-neutral-900">
                  {trackedOrder.customer.firstName} {trackedOrder.customer.lastName}
                </p>
                <p className="mt-0.5 text-neutral-600">
                  Ships to: {trackedOrder.shippingAddress.addressLine1},{' '}
                  {trackedOrder.shippingAddress.city}, {trackedOrder.shippingAddress.state}{' '}
                  {trackedOrder.shippingAddress.postalCode}, {trackedOrder.shippingAddress.country}
                </p>
                <p className="mt-1 font-extrabold tabular-nums text-[#8a6b00]">
                  Total: ${trackedOrder.summary.grandTotal.toFixed(2)} •{' '}
                  {trackedOrder.summary.totalQuantity} item(s)
                </p>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-7 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-3">
              <div>
                <h2 className="text-lg font-black text-neutral-900">Recent Orders</h2>
                <p className="text-xs text-neutral-500">
                  Orders placed from your account or current browser session.
                </p>
              </div>
              <span className="rounded-full bg-neutral-100 px-3 py-1 text-[11px] font-bold text-neutral-700">
                {recentOrders.length} {recentOrders.length === 1 ? 'order' : 'orders'}
              </span>
            </div>

            {recentOrders.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-neutral-200 bg-neutral-50 p-6 text-center text-xs text-neutral-500">
                No recent orders found for this session yet. Complete checkout to view your order history here.
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {recentOrders.slice(0, 5).map((order) => (
                  <div
                    key={order.id}
                    className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 text-xs transition hover:border-neutral-300"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-black text-neutral-900">
                          #{order.orderNumber}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                            ORDER_STATUS_STYLES[order.status]
                          }`}
                        >
                          {order.status}
                        </span>
                      </div>
                      <span className="text-sm font-black tabular-nums text-[#8a6b00]">
                        ${order.summary.grandTotal.toFixed(2)}
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-1 gap-2 text-[11px] text-neutral-600 sm:grid-cols-2">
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
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200/70 pt-2 text-[11px] text-neutral-500">
                      <span>
                        {order.summary.totalQuantity} item(s) •{' '}
                        {order.shippingType === 'residential'
                          ? 'Residential + Liftgate'
                          : 'Commercial / Shop'}
                      </span>
                      <span>{new Date(order.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
