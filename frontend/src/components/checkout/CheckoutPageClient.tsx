'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { cartService } from '@/services/cart.service';
import { authService } from '@/services/auth.service';
import { orderService } from '@/services/order.service';
import type {
  AccountType,
  AddressDetails,
  CardBrand,
  CartData,
  CustomerInfo,
  OrderData,
  PaymentDetails,
  PaymentMethodType,
} from '@/types';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const COUNTRIES = [
  'United States',
  'Canada',
  'United Kingdom',
  'Australia',
  'Mexico',
  'Germany',
  'France',
  'India',
  'Other',
];

const US_STATES = [
  'Alabama',
  'Alaska',
  'Arizona',
  'Arkansas',
  'California',
  'Colorado',
  'Connecticut',
  'Delaware',
  'District of Columbia',
  'Florida',
  'Georgia',
  'Hawaii',
  'Idaho',
  'Illinois',
  'Indiana',
  'Iowa',
  'Kansas',
  'Kentucky',
  'Louisiana',
  'Maine',
  'Maryland',
  'Massachusetts',
  'Michigan',
  'Minnesota',
  'Mississippi',
  'Missouri',
  'Montana',
  'Nebraska',
  'Nevada',
  'New Hampshire',
  'New Jersey',
  'New Mexico',
  'New York',
  'North Carolina',
  'North Dakota',
  'Ohio',
  'Oklahoma',
  'Oregon',
  'Pennsylvania',
  'Rhode Island',
  'South Carolina',
  'South Dakota',
  'Tennessee',
  'Texas',
  'Utah',
  'Vermont',
  'Virginia',
  'Washington',
  'West Virginia',
  'Wisconsin',
  'Wyoming',
];

const PAYMENT_METHODS: {
  id: PaymentMethodType;
  title: string;
  subtitle: string;
  badge: string;
}[] = [
  {
    id: 'card',
    title: 'Credit / Debit Card',
    subtitle: 'Visa, MasterCard, American Express, Discover — verified at dispatch',
    badge: 'Most Popular',
  },
  {
    id: 'invoice',
    title: 'Commercial Shop Invoice / PO',
    subtitle: 'Net-30 commercial billing for verified repair shops & fleet accounts',
    badge: 'Shops & Fleets',
  },
  {
    id: 'financing',
    title: 'Flexible Monthly Financing',
    subtitle: 'Split engine & transmission purchases into monthly installments',
    badge: '0% APR Options',
  },
];

const EMPTY_ADDRESS: AddressDetails = {
  firstName: '',
  lastName: '',
  companyName: '',
  email: '',
  phone: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'United States',
  deliveryInstructions: '',
};

const INPUT_CLASS =
  'mt-1.5 h-10 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-xs text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-[#eab308] focus:ring-2 focus:ring-[#eab308]/20 sm:text-sm';

function splitFullName(fullName?: string): { firstName: string; lastName: string } {
  const cleaned = (fullName || '').trim();
  if (!cleaned) return { firstName: '', lastName: '' };
  const parts = cleaned.split(/\s+/);
  return {
    firstName: parts[0] || '',
    lastName: parts.slice(1).join(' '),
  };
}

function detectCardBrand(rawDigits: string): CardBrand {
  if (/^4/.test(rawDigits)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(rawDigits)) return 'Mastercard';
  if (/^3[47]/.test(rawDigits)) return 'American Express';
  if (/^(6011|65|64[4-9])/.test(rawDigits)) return 'Discover';
  return 'Card';
}

function formatCardNumber(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 19);
  const brand = detectCardBrand(digits);
  if (brand === 'American Express') {
    const p1 = digits.slice(0, 4);
    const p2 = digits.slice(4, 10);
    const p3 = digits.slice(10, 15);
    return [p1, p2, p3].filter(Boolean).join(' ');
  }
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiryInput(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function passesLuhnCheck(digits: string): boolean {
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

function CheckoutSpinner({ className = 'h-4 w-4' }: { className?: string }) {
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

function CheckoutSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading checkout"
      className="animate-fade-in grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start"
    >
      <div className="space-y-6 lg:col-span-8">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm"
          >
            <div className="h-5 w-44 rounded skeleton-shimmer" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="h-10 rounded-xl skeleton-shimmer" />
              <div className="h-10 rounded-xl skeleton-shimmer" />
              <div className="h-10 rounded-xl skeleton-shimmer" />
              <div className="h-10 rounded-xl skeleton-shimmer" />
            </div>
          </div>
        ))}
      </div>
      <aside className="lg:col-span-4">
        <div className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
          <div className="h-6 w-40 rounded skeleton-shimmer" />
          <div className="h-20 rounded-xl skeleton-shimmer" />
          <div className="h-24 rounded-xl skeleton-shimmer" />
          <div className="h-12 rounded-xl skeleton-shimmer" />
        </div>
      </aside>
    </div>
  );
}

export function CheckoutPageClient() {
  const [cart, setCart] = useState<CartData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdatingShipping, setIsUpdatingShipping] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirmedOrder, setConfirmedOrder] = useState<OrderData | null>(null);

  // Customer info (pre-populated from Order Page / Cart API or User)
  const [customer, setCustomer] = useState<CustomerInfo>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    alternatePhone: '',
    companyName: '',
    accountType: 'enthusiast',
    orderNotes: '',
  });

  // Separate Shipping Address state
  const [shippingAddress, setShippingAddress] = useState<AddressDetails>({
    ...EMPTY_ADDRESS,
  });

  // Separate Billing Address state
  const [billingSameAsShipping, setBillingSameAsShipping] = useState(false);
  const [billingAddress, setBillingAddress] = useState<AddressDetails>({
    ...EMPTY_ADDRESS,
  });

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('card');
  const [cardholderName, setCardholderName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [poNumber, setPoNumber] = useState('');

  useEffect(() => {
    const storedUser = authService.getStoredUser();
    const userNames = splitFullName(storedUser?.fullName);

    const hydrateFromCart = (loadedCart: CartData | null) => {
      const saved = loadedCart?.customerInfo;
      const resolvedCustomer: CustomerInfo = {
        firstName: saved?.firstName || userNames.firstName || '',
        lastName: saved?.lastName || userNames.lastName || '',
        email: saved?.email || storedUser?.email || '',
        phone: saved?.phone || storedUser?.phone || '',
        alternatePhone: saved?.alternatePhone || '',
        companyName: saved?.companyName || '',
        accountType:
          (saved?.accountType as AccountType) || storedUser?.accountType || 'enthusiast',
        orderNotes: saved?.orderNotes || '',
      };

      setCustomer((prev) => ({
        firstName: prev.firstName || resolvedCustomer.firstName,
        lastName: prev.lastName || resolvedCustomer.lastName,
        email: prev.email || resolvedCustomer.email,
        phone: prev.phone || resolvedCustomer.phone,
        alternatePhone: prev.alternatePhone || resolvedCustomer.alternatePhone,
        companyName: prev.companyName || resolvedCustomer.companyName,
        accountType: prev.firstName ? prev.accountType : resolvedCustomer.accountType,
        orderNotes: prev.orderNotes || resolvedCustomer.orderNotes,
      }));

      setShippingAddress((prev) => ({
        ...prev,
        firstName: prev.firstName || resolvedCustomer.firstName,
        lastName: prev.lastName || resolvedCustomer.lastName,
        companyName: prev.companyName || resolvedCustomer.companyName || '',
        email: prev.email || resolvedCustomer.email,
        phone: prev.phone || resolvedCustomer.phone,
      }));

      setBillingAddress((prev) => ({
        ...prev,
        firstName: prev.firstName || resolvedCustomer.firstName,
        lastName: prev.lastName || resolvedCustomer.lastName,
        companyName: prev.companyName || resolvedCustomer.companyName || '',
        email: prev.email || resolvedCustomer.email,
        phone: prev.phone || resolvedCustomer.phone,
      }));

      const resolvedFullName = `${resolvedCustomer.firstName} ${resolvedCustomer.lastName}`.trim();
      if (resolvedFullName) {
        setCardholderName((prev) => prev || resolvedFullName);
      }
    };

    const cached = cartService.getCachedCart();
    if (cached) {
      setCart(cached);
      hydrateFromCart(cached);
    } else if (storedUser) {
      hydrateFromCart(null);
    }

    setIsLoading(true);
    cartService
      .getCart()
      .then((freshCart) => {
        setCart(freshCart);
        hydrateFromCart(freshCart);
      })
      .catch((err) => {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Unable to load your cart from the backend server.'
        );
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  function clearError(key: string) {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  }

  function updateCustomer<K extends keyof CustomerInfo>(key: K, value: CustomerInfo[K]) {
    setCustomer((prev) => ({ ...prev, [key]: value }));
    clearError(`customer.${String(key)}`);
  }

  function updateShipping<K extends keyof AddressDetails>(key: K, value: AddressDetails[K]) {
    setShippingAddress((prev) => ({
      ...prev,
      [key]: value,
      ...(key === 'country' && value !== 'United States' ? { state: '' } : {}),
    }));
    clearError(`shipping.${String(key)}`);
  }

  function updateBilling<K extends keyof AddressDetails>(key: K, value: AddressDetails[K]) {
    setBillingAddress((prev) => ({
      ...prev,
      [key]: value,
      ...(key === 'country' && value !== 'United States' ? { state: '' } : {}),
    }));
    clearError(`billing.${String(key)}`);
  }

  function handleSyncContactToShipping() {
    setShippingAddress((prev) => ({
      ...prev,
      firstName: customer.firstName,
      lastName: customer.lastName,
      companyName: customer.companyName || '',
      email: customer.email,
      phone: customer.phone,
    }));
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next['shipping.firstName'];
      delete next['shipping.lastName'];
      delete next['shipping.email'];
      delete next['shipping.phone'];
      return next;
    });
  }

  function handleToggleSameBilling(checked: boolean) {
    setBillingSameAsShipping(checked);
    if (checked) {
      setBillingAddress({
        ...shippingAddress,
        deliveryInstructions: '',
      });
      setFieldErrors((prev) => {
        const next = { ...prev };
        Object.keys(next).forEach((k) => {
          if (k.startsWith('billing.')) delete next[k];
        });
        return next;
      });
    }
  }

  async function handleShippingTypeChange(shippingType: 'commercial' | 'residential') {
    setIsUpdatingShipping(true);
    setErrorMsg('');
    try {
      const updated = await cartService.updateSettings({ shippingType });
      setCart(updated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update delivery method.');
    } finally {
      setIsUpdatingShipping(false);
    }
  }

  function validateCheckoutForm(): boolean {
    const errors: Record<string, string> = {};

    // Validate Customer Information
    if (!customer.firstName.trim()) errors['customer.firstName'] = 'First name is required.';
    if (!customer.lastName.trim()) errors['customer.lastName'] = 'Last name is required.';
    if (!customer.email.trim() || !EMAIL_REGEX.test(customer.email.trim())) {
      errors['customer.email'] = 'Enter a valid email address.';
    }
    if (customer.phone.replace(/\D/g, '').length < 7) {
      errors['customer.phone'] = 'Enter a valid phone number.';
    }

    // Validate Shipping Address
    if (!shippingAddress.firstName.trim())
      errors['shipping.firstName'] = 'Recipient first name is required.';
    if (!shippingAddress.lastName.trim())
      errors['shipping.lastName'] = 'Recipient last name is required.';
    if (!shippingAddress.email.trim() || !EMAIL_REGEX.test(shippingAddress.email.trim())) {
      errors['shipping.email'] = 'Enter a valid shipping contact email.';
    }
    if (shippingAddress.phone.replace(/\D/g, '').length < 7) {
      errors['shipping.phone'] = 'Enter a valid shipping contact phone.';
    }
    if (!shippingAddress.addressLine1.trim() || shippingAddress.addressLine1.trim().length < 3) {
      errors['shipping.addressLine1'] = 'Street address is required.';
    }
    if (!shippingAddress.city.trim()) errors['shipping.city'] = 'City is required.';
    if (!shippingAddress.state.trim()) errors['shipping.state'] = 'State / province is required.';
    if (!shippingAddress.postalCode.trim() || shippingAddress.postalCode.trim().length < 3) {
      errors['shipping.postalCode'] = 'Postal / ZIP code is required.';
    }
    if (!shippingAddress.country.trim()) errors['shipping.country'] = 'Country is required.';

    // Validate Billing Address (if separate)
    if (!billingSameAsShipping) {
      if (!billingAddress.firstName.trim())
        errors['billing.firstName'] = 'Billing first name is required.';
      if (!billingAddress.lastName.trim())
        errors['billing.lastName'] = 'Billing last name is required.';
      if (!billingAddress.email.trim() || !EMAIL_REGEX.test(billingAddress.email.trim())) {
        errors['billing.email'] = 'Enter a valid billing contact email.';
      }
      if (billingAddress.phone.replace(/\D/g, '').length < 7) {
        errors['billing.phone'] = 'Enter a valid billing contact phone.';
      }
      if (!billingAddress.addressLine1.trim() || billingAddress.addressLine1.trim().length < 3) {
        errors['billing.addressLine1'] = 'Billing street address is required.';
      }
      if (!billingAddress.city.trim()) errors['billing.city'] = 'Billing city is required.';
      if (!billingAddress.state.trim())
        errors['billing.state'] = 'Billing state / province is required.';
      if (!billingAddress.postalCode.trim() || billingAddress.postalCode.trim().length < 3) {
        errors['billing.postalCode'] = 'Billing postal / ZIP code is required.';
      }
      if (!billingAddress.country.trim()) errors['billing.country'] = 'Billing country is required.';
    }

    // Validate Card Details when Card payment is selected
    if (paymentMethod === 'card') {
      const cardDigits = cardNumber.replace(/\D/g, '');
      const cardBrand = detectCardBrand(cardDigits);

      if (!cardholderName.trim() || cardholderName.trim().length < 2) {
        errors['card.cardholderName'] = 'Cardholder name is required.';
      }
      if (cardDigits.length < 13 || cardDigits.length > 19 || !passesLuhnCheck(cardDigits)) {
        errors['card.cardNumber'] = 'Enter a valid credit or debit card number.';
      }

      const expiryMatch = cardExpiry.trim().match(/^(\d{2})\/(\d{2})$/);
      if (!expiryMatch) {
        errors['card.expiry'] = 'Use MM/YY format (e.g. 08/28).';
      } else {
        const expMonth = Number(expiryMatch[1]);
        const expYear = 2000 + Number(expiryMatch[2]);
        const now = new Date();
        if (expMonth < 1 || expMonth > 12) {
          errors['card.expiry'] = 'Enter a valid month (01–12).';
        } else if (
          expYear < now.getFullYear() ||
          (expYear === now.getFullYear() && expMonth < now.getMonth() + 1)
        ) {
          errors['card.expiry'] = 'This card is expired.';
        }
      }

      const cvvDigits = cardCvv.replace(/\D/g, '');
      const expectedCvvLen = cardBrand === 'American Express' ? 4 : 3;
      if (cvvDigits.length < expectedCvvLen || cvvDigits.length > 4) {
        errors['card.cvv'] =
          cardBrand === 'American Express'
            ? 'Enter the 4-digit security code.'
            : 'Enter the 3 or 4-digit CVV.';
      }
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setErrorMsg('Please complete all required highlighted fields before placing your order.');
      return false;
    }
    return true;
  }

  async function handlePlaceOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!cart || cart.items.length === 0) return;

    setErrorMsg('');
    if (!validateCheckoutForm()) return;

    setIsSubmitting(true);
    try {
      const normalizedShipping: AddressDetails = {
        firstName: shippingAddress.firstName.trim(),
        lastName: shippingAddress.lastName.trim(),
        companyName: shippingAddress.companyName?.trim() || '',
        email: shippingAddress.email.trim().toLowerCase(),
        phone: shippingAddress.phone.trim(),
        addressLine1: shippingAddress.addressLine1.trim(),
        addressLine2: shippingAddress.addressLine2?.trim() || '',
        city: shippingAddress.city.trim(),
        state: shippingAddress.state.trim(),
        postalCode: shippingAddress.postalCode.trim(),
        country: shippingAddress.country.trim(),
        deliveryInstructions: shippingAddress.deliveryInstructions?.trim() || '',
      };

      const normalizedBilling: AddressDetails = billingSameAsShipping
        ? { ...normalizedShipping, deliveryInstructions: '' }
        : {
            firstName: billingAddress.firstName.trim(),
            lastName: billingAddress.lastName.trim(),
            companyName: billingAddress.companyName?.trim() || '',
            email: billingAddress.email.trim().toLowerCase(),
            phone: billingAddress.phone.trim(),
            addressLine1: billingAddress.addressLine1.trim(),
            addressLine2: billingAddress.addressLine2?.trim() || '',
            city: billingAddress.city.trim(),
            state: billingAddress.state.trim(),
            postalCode: billingAddress.postalCode.trim(),
            country: billingAddress.country.trim(),
          };

      let paymentDetails: PaymentDetails | undefined;
      if (paymentMethod === 'card') {
        const cardDigits = cardNumber.replace(/\D/g, '');
        const [expMonth = '', expYearShort = ''] = cardExpiry.trim().split('/');
        paymentDetails = {
          cardholderName: cardholderName.trim(),
          cardBrand: detectCardBrand(cardDigits),
          cardLast4: cardDigits.slice(-4),
          expiryMonth: expMonth.padStart(2, '0'),
          expiryYear: expYearShort.length === 2 ? `20${expYearShort}` : expYearShort,
        };
      } else if (paymentMethod === 'invoice' && poNumber.trim()) {
        paymentDetails = {
          poNumber: poNumber.trim(),
        };
      }

      const result = await orderService.createOrder({
        customer: {
          firstName: customer.firstName.trim(),
          lastName: customer.lastName.trim(),
          email: customer.email.trim().toLowerCase(),
          phone: customer.phone.trim(),
          alternatePhone: customer.alternatePhone?.trim() || '',
          companyName: customer.companyName?.trim() || '',
          accountType: customer.accountType,
          orderNotes: customer.orderNotes?.trim() || '',
        },
        shippingAddress: normalizedShipping,
        billingSameAsShipping,
        billingAddress: normalizedBilling,
        shippingType: cart.shippingType,
        premiumLaborWarranty: cart.premiumLaborWarranty === true,
        liftgateRequired: cart.liftgateRequired === true,
        paymentMethod,
        paymentDetails,
      });

      // Clear sensitive card inputs immediately after submission
      setCardNumber('');
      setCardExpiry('');
      setCardCvv('');

      setCart(result.cart);
      setConfirmedOrder(result.order);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to submit your order. Please verify your details and try again.'
      );
    } finally {
      setIsSubmitting(false);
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
    <main className="min-h-screen bg-neutral-50 pb-16">
      {/* Dark Hero Banner & 3-Step Progress Header */}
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
            <Link href="/cart" className="transition hover:text-white">
              Order Details
            </Link>
            <span>/</span>
            <span className="font-bold text-white">Checkout</span>
          </nav>

          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center lg:gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#facc15] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-neutral-950 sm:text-[11px]">
                Automobilic Secure Checkout
              </span>
              <h1 className="mt-2.5 text-2xl font-black tracking-tight sm:text-3xl lg:text-4xl">
                {confirmedOrder ? 'Order Confirmed' : 'Shipping & Billing Checkout'}
              </h1>
              <p className="mt-1 text-xs text-neutral-300 sm:text-sm">
                {confirmedOrder
                  ? `Order #${confirmedOrder.orderNumber} has been recorded and queued for VIN verification and warehouse dispatch.`
                  : 'Complete your shipping address, billing address, and contact details to finalize your parts order.'}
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

              <Link
                href="/cart"
                className="flex flex-col items-center gap-1.5 text-center transition hover:opacity-90 sm:flex-row sm:gap-2.5 sm:text-left"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-xs font-black text-neutral-950">
                  ✓
                </span>
                <div className="min-w-0">
                  <span className="block text-[10px] font-bold uppercase text-emerald-400">
                    Step 2
                  </span>
                  <span className="block text-[11px] font-bold leading-tight text-white sm:text-xs">
                    Order &amp; Customer Info
                  </span>
                </div>
              </Link>

              <div className="flex flex-col items-center gap-1.5 text-center sm:flex-row sm:gap-2.5 sm:text-left">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-black text-neutral-950 ${
                    confirmedOrder ? 'bg-emerald-500' : 'bg-[#facc15]'
                  }`}
                >
                  {confirmedOrder ? '✓' : '3'}
                </span>
                <div className="min-w-0">
                  <span
                    className={`block text-[10px] font-bold uppercase ${
                      confirmedOrder ? 'text-emerald-400' : 'text-[#facc15]'
                    }`}
                  >
                    Step 3
                  </span>
                  <span className="block text-[11px] font-bold leading-tight text-white sm:text-xs">
                    Checkout &amp; Dispatch
                  </span>
                </div>
              </div>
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

        {/* Order Confirmation Screen */}
        {confirmedOrder ? (
          <div className="animate-scale-in space-y-6">
            <div className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-col justify-between gap-4 border-b border-neutral-200 pb-6 sm:flex-row sm:items-center">
                <div className="flex items-start gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xl font-black text-white">
                    ✓
                  </span>
                  <div>
                    <span className="inline-block rounded-full bg-emerald-100 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-800">
                      Order {confirmedOrder.status} • Fitment Queued
                    </span>
                    <h2 className="mt-1.5 text-xl font-black text-neutral-900 sm:text-2xl">
                      Thank you, {confirmedOrder.customer.firstName} {confirmedOrder.customer.lastName}!
                    </h2>
                    <p className="mt-1 text-xs text-neutral-500">
                      Order{' '}
                      <strong className="font-mono font-extrabold text-neutral-900">
                        #{confirmedOrder.orderNumber}
                      </strong>{' '}
                      • Placed on {new Date(confirmedOrder.createdAt).toLocaleString()} • Confirmation sent to{' '}
                      <strong className="text-neutral-800">{confirmedOrder.customer.email}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <Link
                    href="/cart"
                    className="inline-flex items-center justify-center rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-xs font-extrabold text-neutral-900 transition hover:border-neutral-950"
                  >
                    View &amp; Track Orders
                  </Link>
                  <Link
                    href="/parts"
                    className="inline-flex items-center justify-center rounded-xl bg-[#facc15] px-5 py-2.5 text-xs font-extrabold text-neutral-950 transition hover:bg-[#eab308]"
                  >
                    Continue Shopping →
                  </Link>
                </div>
              </div>

              {/* Customer, Shipping & Billing Summary Cards */}
              <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-xs">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#8a6b00]">
                    Customer Details
                  </span>
                  <p className="mt-1.5 font-bold text-neutral-900">
                    {confirmedOrder.customer.firstName} {confirmedOrder.customer.lastName}
                  </p>
                  {confirmedOrder.customer.companyName && (
                    <p className="text-neutral-600">{confirmedOrder.customer.companyName}</p>
                  )}
                  <p className="mt-1 text-neutral-600">{confirmedOrder.customer.email}</p>
                  <p className="text-neutral-600">{confirmedOrder.customer.phone}</p>
                  {confirmedOrder.customer.alternatePhone && (
                    <p className="text-neutral-500">
                      Alt: {confirmedOrder.customer.alternatePhone}
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-xs">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#8a6b00]">
                    Shipping Address
                  </span>
                  <p className="mt-1.5 font-bold text-neutral-900">
                    {confirmedOrder.shippingAddress.firstName}{' '}
                    {confirmedOrder.shippingAddress.lastName}
                  </p>
                  {confirmedOrder.shippingAddress.companyName && (
                    <p className="text-neutral-600">
                      {confirmedOrder.shippingAddress.companyName}
                    </p>
                  )}
                  <p className="mt-1 text-neutral-600">
                    {confirmedOrder.shippingAddress.addressLine1}
                    {confirmedOrder.shippingAddress.addressLine2
                      ? `, ${confirmedOrder.shippingAddress.addressLine2}`
                      : ''}
                  </p>
                  <p className="text-neutral-600">
                    {confirmedOrder.shippingAddress.city}, {confirmedOrder.shippingAddress.state}{' '}
                    {confirmedOrder.shippingAddress.postalCode}
                  </p>
                  <p className="text-neutral-600">{confirmedOrder.shippingAddress.country}</p>
                  <p className="mt-1 text-neutral-500">
                    Tel: {confirmedOrder.shippingAddress.phone}
                  </p>
                </div>

                <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-xs">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#8a6b00]">
                    Billing Address
                  </span>
                  <p className="mt-1.5 font-bold text-neutral-900">
                    {confirmedOrder.billingAddress.firstName}{' '}
                    {confirmedOrder.billingAddress.lastName}
                  </p>
                  {confirmedOrder.billingAddress.companyName && (
                    <p className="text-neutral-600">
                      {confirmedOrder.billingAddress.companyName}
                    </p>
                  )}
                  <p className="mt-1 text-neutral-600">
                    {confirmedOrder.billingAddress.addressLine1}
                    {confirmedOrder.billingAddress.addressLine2
                      ? `, ${confirmedOrder.billingAddress.addressLine2}`
                      : ''}
                  </p>
                  <p className="text-neutral-600">
                    {confirmedOrder.billingAddress.city}, {confirmedOrder.billingAddress.state}{' '}
                    {confirmedOrder.billingAddress.postalCode}
                  </p>
                  <p className="text-neutral-600">{confirmedOrder.billingAddress.country}</p>
                  <p className="mt-1 text-neutral-500">
                    {confirmedOrder.billingAddress.email} • {confirmedOrder.billingAddress.phone}
                  </p>
                </div>
              </div>

              {/* Ordered Items */}
              <div className="mt-6">
                <h3 className="text-sm font-black text-neutral-900">
                  Ordered Parts ({confirmedOrder.summary.totalQuantity} items)
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {confirmedOrder.items.map((item) => (
                    <div
                      key={item.partId}
                      className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-xs"
                    >
                      <p className="font-bold text-neutral-900">{item.part}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-neutral-500">
                        SKU: {item.sku}
                      </p>
                      {item.year && item.make && (
                        <p className="mt-1 font-semibold text-neutral-700">
                          Fits: {item.year} {item.make} {item.model}
                        </p>
                      )}
                      {item.vin && (
                        <p className="mt-1 font-mono text-[11px] font-bold text-emerald-700">VIN: {item.vin}</p>
                      )}
                      <p className="mt-1 font-bold tabular-nums text-[#8a6b00]">
                        Qty: {item.quantity} • ${item.lineSubtotal.toFixed(2)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Final Totals */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-neutral-200 pt-5 text-sm">
                <div className="text-xs text-neutral-600">
                  <span className="font-bold text-neutral-900">Delivery Method:</span>{' '}
                  {confirmedOrder.shippingType === 'residential'
                    ? 'Residential Address ($49.00)'
                    : 'Commercial / Repair Shop (FREE)'}{' '}
                  • <span className="font-bold text-neutral-900">Payment:</span>{' '}
                  {PAYMENT_METHODS.find((m) => m.id === confirmedOrder.paymentMethod)?.title ||
                    confirmedOrder.paymentMethod}
                  {confirmedOrder.paymentMethod === 'card' &&
                    confirmedOrder.paymentDetails?.cardLast4 && (
                      <span className="ml-1 font-mono font-bold text-neutral-900">
                        ({confirmedOrder.paymentDetails.cardBrand || 'Card'} ••••{' '}
                        {confirmedOrder.paymentDetails.cardLast4}
                        {confirmedOrder.paymentDetails.expiryMonth &&
                        confirmedOrder.paymentDetails.expiryYear
                          ? `, Exp ${confirmedOrder.paymentDetails.expiryMonth}/${confirmedOrder.paymentDetails.expiryYear.slice(-2)}`
                          : ''}
                        )
                      </span>
                    )}
                  {confirmedOrder.paymentMethod === 'invoice' &&
                    confirmedOrder.paymentDetails?.poNumber && (
                      <span className="ml-1 font-mono font-bold text-neutral-900">
                        (PO #{confirmedOrder.paymentDetails.poNumber})
                      </span>
                    )}
                </div>
                <div className="text-right">
                  <span className="block text-xs text-neutral-500">Order Total</span>
                  <span className="text-2xl font-black tabular-nums text-[#8a6b00]">
                    ${confirmedOrder.summary.grandTotal.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : isLoading && items.length === 0 ? (
          <CheckoutSkeleton />
        ) : items.length === 0 ? (
          <div className="animate-fade-up rounded-2xl border border-neutral-200 bg-white p-10 text-center shadow-sm sm:p-14">
            <h2 className="text-xl font-black text-neutral-900">No items ready for checkout</h2>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-neutral-500 sm:text-sm">
              Your cart is currently empty. Add auto parts from our catalog or review your order page first.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/parts"
                className="inline-flex items-center rounded-xl bg-[#facc15] px-6 py-3 text-xs font-extrabold text-neutral-950 transition hover:bg-[#eab308]"
              >
                Browse Auto Parts
              </Link>
              <Link
                href="/cart"
                className="inline-flex items-center rounded-xl border border-neutral-300 bg-white px-6 py-3 text-xs font-extrabold text-neutral-800 transition hover:border-neutral-950"
              >
                Return to Order Page
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handlePlaceOrder}
            noValidate
            className="animate-fade-up grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start"
          >
            {/* Left 8 Columns: Contact, Shipping Address, Billing Address, Payment */}
            <div className="space-y-6 lg:col-span-8">
              {/* Section 1: Customer & Contact Details */}
              <section
                aria-labelledby="checkout-contact-heading"
                className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-7"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-100 pb-4">
                  <div>
                    <span className="inline-flex items-center rounded-md bg-yellow-50 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#8a6b00] ring-1 ring-inset ring-yellow-200">
                      Section 1 • Contact Details
                    </span>
                    <h2
                      id="checkout-contact-heading"
                      className="mt-2 text-lg font-black text-neutral-900"
                    >
                      Customer Contact Information
                    </h2>
                    <p className="mt-0.5 text-xs text-neutral-500">
                      Pre-filled from your Order Page. Used for order confirmation and freight tracking alerts.
                    </p>
                  </div>
                  <Link
                    href="/cart"
                    className="text-xs font-bold text-[#8a6b00] hover:underline"
                  >
                    ← Back to Order Page
                  </Link>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="checkout-cust-first"
                      className="block text-xs font-bold text-neutral-700"
                    >
                      First Name <span className="text-[#8a6b00]">*</span>
                    </label>
                    <input
                      id="checkout-cust-first"
                      type="text"
                      required
                      autoComplete="given-name"
                      value={customer.firstName}
                      onChange={(e) => updateCustomer('firstName', e.target.value)}
                      placeholder="Alex"
                      className={`${INPUT_CLASS} ${
                        fieldErrors['customer.firstName'] ? 'border-red-400' : ''
                      }`}
                    />
                    {fieldErrors['customer.firstName'] && (
                      <p className="mt-1 text-[11px] font-semibold text-red-600">
                        {fieldErrors['customer.firstName']}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-cust-last"
                      className="block text-xs font-bold text-neutral-700"
                    >
                      Last Name <span className="text-[#8a6b00]">*</span>
                    </label>
                    <input
                      id="checkout-cust-last"
                      type="text"
                      required
                      autoComplete="family-name"
                      value={customer.lastName}
                      onChange={(e) => updateCustomer('lastName', e.target.value)}
                      placeholder="Mercer"
                      className={`${INPUT_CLASS} ${
                        fieldErrors['customer.lastName'] ? 'border-red-400' : ''
                      }`}
                    />
                    {fieldErrors['customer.lastName'] && (
                      <p className="mt-1 text-[11px] font-semibold text-red-600">
                        {fieldErrors['customer.lastName']}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-cust-email"
                      className="block text-xs font-bold text-neutral-700"
                    >
                      Email Address <span className="text-[#8a6b00]">*</span>
                    </label>
                    <input
                      id="checkout-cust-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={customer.email}
                      onChange={(e) => updateCustomer('email', e.target.value)}
                      placeholder="alex.mercer@example.com"
                      className={`${INPUT_CLASS} ${
                        fieldErrors['customer.email'] ? 'border-red-400' : ''
                      }`}
                    />
                    {fieldErrors['customer.email'] && (
                      <p className="mt-1 text-[11px] font-semibold text-red-600">
                        {fieldErrors['customer.email']}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-cust-phone"
                      className="block text-xs font-bold text-neutral-700"
                    >
                      Phone Number <span className="text-[#8a6b00]">*</span>
                    </label>
                    <input
                      id="checkout-cust-phone"
                      type="tel"
                      required
                      autoComplete="tel"
                      value={customer.phone}
                      onChange={(e) => updateCustomer('phone', e.target.value)}
                      placeholder="(800) 555-0199"
                      className={`${INPUT_CLASS} ${
                        fieldErrors['customer.phone'] ? 'border-red-400' : ''
                      }`}
                    />
                    {fieldErrors['customer.phone'] && (
                      <p className="mt-1 text-[11px] font-semibold text-red-600">
                        {fieldErrors['customer.phone']}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-cust-company"
                      className="block text-xs font-bold text-neutral-700"
                    >
                      Company / Repair Shop Name{' '}
                      <span className="font-normal text-neutral-400">(Optional)</span>
                    </label>
                    <input
                      id="checkout-cust-company"
                      type="text"
                      autoComplete="organization"
                      value={customer.companyName || ''}
                      onChange={(e) => updateCustomer('companyName', e.target.value)}
                      placeholder="Mercer Performance Auto Repair"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-cust-alt-phone"
                      className="block text-xs font-bold text-neutral-700"
                    >
                      Alternate Phone{' '}
                      <span className="font-normal text-neutral-400">(Optional)</span>
                    </label>
                    <input
                      id="checkout-cust-alt-phone"
                      type="tel"
                      value={customer.alternatePhone || ''}
                      onChange={(e) => updateCustomer('alternatePhone', e.target.value)}
                      placeholder="Secondary line or shop desk"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              </section>

              {/* Section 2: Shipping Address */}
              <section
                aria-labelledby="shipping-address-heading"
                className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-7"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-100 pb-4">
                  <div>
                    <span className="inline-flex items-center rounded-md bg-yellow-50 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#8a6b00] ring-1 ring-inset ring-yellow-200">
                      Section 2 • Freight Destination
                    </span>
                    <h2
                      id="shipping-address-heading"
                      className="mt-2 text-lg font-black text-neutral-900"
                    >
                      Shipping Address
                    </h2>
                    <p className="mt-0.5 text-xs text-neutral-500">
                      Where should we deliver your parts? Enter the full street address and carrier contact details.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSyncContactToShipping}
                    className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-[11px] font-bold text-neutral-700 transition hover:border-[#eab308] hover:text-neutral-950"
                  >
                    Copy Contact Details
                  </button>
                </div>

                {/* Delivery Destination Selector */}
                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label
                    className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3.5 text-xs transition ${
                      cart?.shippingType !== 'residential'
                        ? 'border-[#eab308] bg-yellow-50/70 ring-1 ring-[#eab308]'
                        : 'border-neutral-200 bg-neutral-50 hover:border-neutral-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="checkoutShippingType"
                      disabled={isUpdatingShipping}
                      checked={cart?.shippingType !== 'residential'}
                      onChange={() => handleShippingTypeChange('commercial')}
                      className="mt-0.5 accent-[#eab308]"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2 font-bold text-neutral-900">
                        <span>Commercial / Repair Shop</span>
                        <span className="text-emerald-600">FREE</span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-neutral-500">
                        Business address with dock or forklift bay access
                      </p>
                    </div>
                  </label>

                  <label
                    className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3.5 text-xs transition ${
                      cart?.shippingType === 'residential'
                        ? 'border-[#eab308] bg-yellow-50/70 ring-1 ring-[#eab308]'
                        : 'border-neutral-200 bg-neutral-50 hover:border-neutral-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="checkoutShippingType"
                      disabled={isUpdatingShipping}
                      checked={cart?.shippingType === 'residential'}
                      onChange={() => handleShippingTypeChange('residential')}
                      className="mt-0.5 accent-[#eab308]"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2 font-bold text-neutral-900">
                        <span>Residential Address</span>
                        <span>$49.00</span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-neutral-500">
                          Delivery to a home or residential address
                      </p>
                    </div>
                  </label>
                </div>

                {/* Shipping Form Fields */}
                <div className="mt-5 space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="shipping-first-name"
                        className="block text-xs font-bold text-neutral-700"
                      >
                        Recipient First Name <span className="text-[#8a6b00]">*</span>
                      </label>
                      <input
                        id="shipping-first-name"
                        type="text"
                        required
                        autoComplete="shipping given-name"
                        value={shippingAddress.firstName}
                        onChange={(e) => updateShipping('firstName', e.target.value)}
                        placeholder="Alex"
                        className={`${INPUT_CLASS} ${
                          fieldErrors['shipping.firstName'] ? 'border-red-400' : ''
                        }`}
                      />
                      {fieldErrors['shipping.firstName'] && (
                        <p className="mt-1 text-[11px] font-semibold text-red-600">
                          {fieldErrors['shipping.firstName']}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="shipping-last-name"
                        className="block text-xs font-bold text-neutral-700"
                      >
                        Recipient Last Name <span className="text-[#8a6b00]">*</span>
                      </label>
                      <input
                        id="shipping-last-name"
                        type="text"
                        required
                        autoComplete="shipping family-name"
                        value={shippingAddress.lastName}
                        onChange={(e) => updateShipping('lastName', e.target.value)}
                        placeholder="Mercer"
                        className={`${INPUT_CLASS} ${
                          fieldErrors['shipping.lastName'] ? 'border-red-400' : ''
                        }`}
                      />
                      {fieldErrors['shipping.lastName'] && (
                        <p className="mt-1 text-[11px] font-semibold text-red-600">
                          {fieldErrors['shipping.lastName']}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="shipping-company"
                      className="block text-xs font-bold text-neutral-700"
                    >
                      Business / Repair Shop Name{' '}
                      <span className="font-normal text-neutral-400">(Optional)</span>
                    </label>
                    <input
                      id="shipping-company"
                      type="text"
                      autoComplete="shipping organization"
                      value={shippingAddress.companyName || ''}
                      onChange={(e) => updateShipping('companyName', e.target.value)}
                      placeholder="e.g. Precision Drivetrain Service Center"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="shipping-email"
                        className="block text-xs font-bold text-neutral-700"
                      >
                        Shipping Contact Email <span className="text-[#8a6b00]">*</span>
                      </label>
                      <input
                        id="shipping-email"
                        type="email"
                        required
                        autoComplete="shipping email"
                        value={shippingAddress.email}
                        onChange={(e) => updateShipping('email', e.target.value)}
                        placeholder="receiving@example.com"
                        className={`${INPUT_CLASS} ${
                          fieldErrors['shipping.email'] ? 'border-red-400' : ''
                        }`}
                      />
                      {fieldErrors['shipping.email'] && (
                        <p className="mt-1 text-[11px] font-semibold text-red-600">
                          {fieldErrors['shipping.email']}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="shipping-phone"
                        className="block text-xs font-bold text-neutral-700"
                      >
                        Shipping Contact Phone <span className="text-[#8a6b00]">*</span>
                      </label>
                      <input
                        id="shipping-phone"
                        type="tel"
                        required
                        autoComplete="shipping tel"
                        value={shippingAddress.phone}
                        onChange={(e) => updateShipping('phone', e.target.value)}
                        placeholder="(800) 555-0199"
                        className={`${INPUT_CLASS} ${
                          fieldErrors['shipping.phone'] ? 'border-red-400' : ''
                        }`}
                      />
                      {fieldErrors['shipping.phone'] && (
                        <p className="mt-1 text-[11px] font-semibold text-red-600">
                          {fieldErrors['shipping.phone']}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="shipping-address1"
                      className="block text-xs font-bold text-neutral-700"
                    >
                      Street Address <span className="text-[#8a6b00]">*</span>
                    </label>
                    <input
                      id="shipping-address1"
                      type="text"
                      required
                      autoComplete="shipping address-line1"
                      value={shippingAddress.addressLine1}
                      onChange={(e) => updateShipping('addressLine1', e.target.value)}
                      placeholder="742 Evergreen Industrial Pkwy"
                      className={`${INPUT_CLASS} ${
                        fieldErrors['shipping.addressLine1'] ? 'border-red-400' : ''
                      }`}
                    />
                    {fieldErrors['shipping.addressLine1'] && (
                      <p className="mt-1 text-[11px] font-semibold text-red-600">
                        {fieldErrors['shipping.addressLine1']}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="shipping-address2"
                      className="block text-xs font-bold text-neutral-700"
                    >
                      Apartment, Suite, Bay, Unit{' '}
                      <span className="font-normal text-neutral-400">(Optional)</span>
                    </label>
                    <input
                      id="shipping-address2"
                      type="text"
                      autoComplete="shipping address-line2"
                      value={shippingAddress.addressLine2 || ''}
                      onChange={(e) => updateShipping('addressLine2', e.target.value)}
                      placeholder="Suite B / Service Bay 4"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="shipping-city"
                        className="block text-xs font-bold text-neutral-700"
                      >
                        City <span className="text-[#8a6b00]">*</span>
                      </label>
                      <input
                        id="shipping-city"
                        type="text"
                        required
                        autoComplete="shipping address-level2"
                        value={shippingAddress.city}
                        onChange={(e) => updateShipping('city', e.target.value)}
                        placeholder="Detroit"
                        className={`${INPUT_CLASS} ${
                          fieldErrors['shipping.city'] ? 'border-red-400' : ''
                        }`}
                      />
                      {fieldErrors['shipping.city'] && (
                        <p className="mt-1 text-[11px] font-semibold text-red-600">
                          {fieldErrors['shipping.city']}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="shipping-state"
                        className="block text-xs font-bold text-neutral-700"
                      >
                        State / Province <span className="text-[#8a6b00]">*</span>
                      </label>
                      {shippingAddress.country === 'United States' ? (
                        <select
                          id="shipping-state"
                          required
                          autoComplete="shipping address-level1"
                          value={shippingAddress.state}
                          onChange={(e) => updateShipping('state', e.target.value)}
                          className={`${INPUT_CLASS} ${
                            fieldErrors['shipping.state'] ? 'border-red-400' : ''
                          }`}
                        >
                          <option value="">Select state...</option>
                          {US_STATES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          id="shipping-state"
                          type="text"
                          required
                          autoComplete="shipping address-level1"
                          value={shippingAddress.state}
                          onChange={(e) => updateShipping('state', e.target.value)}
                          placeholder="State / Province / Region"
                          className={`${INPUT_CLASS} ${
                            fieldErrors['shipping.state'] ? 'border-red-400' : ''
                          }`}
                        />
                      )}
                      {fieldErrors['shipping.state'] && (
                        <p className="mt-1 text-[11px] font-semibold text-red-600">
                          {fieldErrors['shipping.state']}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="shipping-postal"
                        className="block text-xs font-bold text-neutral-700"
                      >
                        Postal / ZIP Code <span className="text-[#8a6b00]">*</span>
                      </label>
                      <input
                        id="shipping-postal"
                        type="text"
                        required
                        autoComplete="shipping postal-code"
                        value={shippingAddress.postalCode}
                        onChange={(e) => updateShipping('postalCode', e.target.value)}
                        placeholder="48202"
                        className={`${INPUT_CLASS} ${
                          fieldErrors['shipping.postalCode'] ? 'border-red-400' : ''
                        }`}
                      />
                      {fieldErrors['shipping.postalCode'] && (
                        <p className="mt-1 text-[11px] font-semibold text-red-600">
                          {fieldErrors['shipping.postalCode']}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="shipping-country"
                        className="block text-xs font-bold text-neutral-700"
                      >
                        Country <span className="text-[#8a6b00]">*</span>
                      </label>
                      <select
                        id="shipping-country"
                        required
                        autoComplete="shipping country-name"
                        value={shippingAddress.country}
                        onChange={(e) => updateShipping('country', e.target.value)}
                        className={`${INPUT_CLASS} ${
                          fieldErrors['shipping.country'] ? 'border-red-400' : ''
                        }`}
                      >
                        {COUNTRIES.map((country) => (
                          <option key={country} value={country}>
                            {country}
                          </option>
                        ))}
                      </select>
                      {fieldErrors['shipping.country'] && (
                        <p className="mt-1 text-[11px] font-semibold text-red-600">
                          {fieldErrors['shipping.country']}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="shipping-instructions"
                      className="block text-xs font-bold text-neutral-700"
                    >
                      Delivery Instructions{' '}
                      <span className="font-normal text-neutral-400">(Optional)</span>
                    </label>
                    <textarea
                      id="shipping-instructions"
                      rows={2}
                      value={shippingAddress.deliveryInstructions || ''}
                      onChange={(e) => updateShipping('deliveryInstructions', e.target.value)}
                      placeholder="Gate code, dock hours, call 30 minutes prior to freight arrival..."
                      className="mt-1.5 w-full rounded-xl border border-neutral-200 bg-white p-3.5 text-xs text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-[#eab308] focus:ring-2 focus:ring-[#eab308]/20 sm:text-sm"
                    />
                  </div>
                </div>
              </section>

              {/* Section 3: Billing Address (Separate Section) */}
              <section
                aria-labelledby="billing-address-heading"
                className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-7"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-100 pb-4">
                  <div>
                    <span className="inline-flex items-center rounded-md bg-yellow-50 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#8a6b00] ring-1 ring-inset ring-yellow-200">
                      Section 3 • Billing Details
                    </span>
                    <h2
                      id="billing-address-heading"
                      className="mt-2 text-lg font-black text-neutral-900"
                    >
                      Billing Address
                    </h2>
                    <p className="mt-0.5 text-xs text-neutral-500">
                      Provide the billing address associated with your payment method or commercial shop account.
                    </p>
                  </div>
                </div>

                {/* Same as Shipping Toggle */}
                <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-xs font-bold text-neutral-800 transition hover:border-[#eab308]">
                  <input
                    id="billing-same-as-shipping"
                    type="checkbox"
                    checked={billingSameAsShipping}
                    onChange={(e) => handleToggleSameBilling(e.target.checked)}
                    className="h-4 w-4 rounded border-neutral-300 accent-[#eab308]"
                  />
                  <span>Billing address is the same as my shipping address</span>
                </label>

                {billingSameAsShipping ? (
                  <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-xs text-neutral-700">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
                      Synced with Shipping Address
                    </span>
                    <p className="mt-1 font-bold text-neutral-900">
                      {shippingAddress.firstName || customer.firstName}{' '}
                      {shippingAddress.lastName || customer.lastName}
                      {shippingAddress.companyName ? ` • ${shippingAddress.companyName}` : ''}
                    </p>
                    <p className="mt-0.5">
                      {shippingAddress.addressLine1 || 'Enter street address above'}
                      {shippingAddress.addressLine2 ? `, ${shippingAddress.addressLine2}` : ''}
                    </p>
                    <p>
                      {[shippingAddress.city, shippingAddress.state, shippingAddress.postalCode]
                        .filter(Boolean)
                        .join(', ') || 'City, State, Postal Code'}
                      {shippingAddress.country ? ` — ${shippingAddress.country}` : ''}
                    </p>
                    <p className="mt-0.5 text-neutral-500">
                      {shippingAddress.email || customer.email} •{' '}
                      {shippingAddress.phone || customer.phone}
                    </p>
                  </div>
                ) : (
                  <div className="mt-5 space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="billing-first-name"
                          className="block text-xs font-bold text-neutral-700"
                        >
                          Billing First Name <span className="text-[#8a6b00]">*</span>
                        </label>
                        <input
                          id="billing-first-name"
                          type="text"
                          required
                          autoComplete="billing given-name"
                          value={billingAddress.firstName}
                          onChange={(e) => updateBilling('firstName', e.target.value)}
                          placeholder="Alex"
                          className={`${INPUT_CLASS} ${
                            fieldErrors['billing.firstName'] ? 'border-red-400' : ''
                          }`}
                        />
                        {fieldErrors['billing.firstName'] && (
                          <p className="mt-1 text-[11px] font-semibold text-red-600">
                            {fieldErrors['billing.firstName']}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="billing-last-name"
                          className="block text-xs font-bold text-neutral-700"
                        >
                          Billing Last Name <span className="text-[#8a6b00]">*</span>
                        </label>
                        <input
                          id="billing-last-name"
                          type="text"
                          required
                          autoComplete="billing family-name"
                          value={billingAddress.lastName}
                          onChange={(e) => updateBilling('lastName', e.target.value)}
                          placeholder="Mercer"
                          className={`${INPUT_CLASS} ${
                            fieldErrors['billing.lastName'] ? 'border-red-400' : ''
                          }`}
                        />
                        {fieldErrors['billing.lastName'] && (
                          <p className="mt-1 text-[11px] font-semibold text-red-600">
                            {fieldErrors['billing.lastName']}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="billing-company"
                        className="block text-xs font-bold text-neutral-700"
                      >
                        Company / Billing Entity{' '}
                        <span className="font-normal text-neutral-400">(Optional)</span>
                      </label>
                      <input
                        id="billing-company"
                        type="text"
                        autoComplete="billing organization"
                        value={billingAddress.companyName || ''}
                        onChange={(e) => updateBilling('companyName', e.target.value)}
                        placeholder="Company or accounts payable name"
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="billing-email"
                          className="block text-xs font-bold text-neutral-700"
                        >
                          Billing Contact Email <span className="text-[#8a6b00]">*</span>
                        </label>
                        <input
                          id="billing-email"
                          type="email"
                          required
                          autoComplete="billing email"
                          value={billingAddress.email}
                          onChange={(e) => updateBilling('email', e.target.value)}
                          placeholder="billing@example.com"
                          className={`${INPUT_CLASS} ${
                            fieldErrors['billing.email'] ? 'border-red-400' : ''
                          }`}
                        />
                        {fieldErrors['billing.email'] && (
                          <p className="mt-1 text-[11px] font-semibold text-red-600">
                            {fieldErrors['billing.email']}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="billing-phone"
                          className="block text-xs font-bold text-neutral-700"
                        >
                          Billing Contact Phone <span className="text-[#8a6b00]">*</span>
                        </label>
                        <input
                          id="billing-phone"
                          type="tel"
                          required
                          autoComplete="billing tel"
                          value={billingAddress.phone}
                          onChange={(e) => updateBilling('phone', e.target.value)}
                          placeholder="(800) 555-0199"
                          className={`${INPUT_CLASS} ${
                            fieldErrors['billing.phone'] ? 'border-red-400' : ''
                          }`}
                        />
                        {fieldErrors['billing.phone'] && (
                          <p className="mt-1 text-[11px] font-semibold text-red-600">
                            {fieldErrors['billing.phone']}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="billing-address1"
                        className="block text-xs font-bold text-neutral-700"
                      >
                        Billing Street Address <span className="text-[#8a6b00]">*</span>
                      </label>
                      <input
                        id="billing-address1"
                        type="text"
                        required
                        autoComplete="billing address-line1"
                        value={billingAddress.addressLine1}
                        onChange={(e) => updateBilling('addressLine1', e.target.value)}
                        placeholder="1550 Corporate Plaza Dr"
                        className={`${INPUT_CLASS} ${
                          fieldErrors['billing.addressLine1'] ? 'border-red-400' : ''
                        }`}
                      />
                      {fieldErrors['billing.addressLine1'] && (
                        <p className="mt-1 text-[11px] font-semibold text-red-600">
                          {fieldErrors['billing.addressLine1']}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="billing-address2"
                        className="block text-xs font-bold text-neutral-700"
                      >
                        Apartment, Suite, Floor{' '}
                        <span className="font-normal text-neutral-400">(Optional)</span>
                      </label>
                      <input
                        id="billing-address2"
                        type="text"
                        autoComplete="billing address-line2"
                        value={billingAddress.addressLine2 || ''}
                        onChange={(e) => updateBilling('addressLine2', e.target.value)}
                        placeholder="Suite 210"
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="billing-city"
                          className="block text-xs font-bold text-neutral-700"
                        >
                          City <span className="text-[#8a6b00]">*</span>
                        </label>
                        <input
                          id="billing-city"
                          type="text"
                          required
                          autoComplete="billing address-level2"
                          value={billingAddress.city}
                          onChange={(e) => updateBilling('city', e.target.value)}
                          placeholder="Chicago"
                          className={`${INPUT_CLASS} ${
                            fieldErrors['billing.city'] ? 'border-red-400' : ''
                          }`}
                        />
                        {fieldErrors['billing.city'] && (
                          <p className="mt-1 text-[11px] font-semibold text-red-600">
                            {fieldErrors['billing.city']}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="billing-state"
                          className="block text-xs font-bold text-neutral-700"
                        >
                          State / Province <span className="text-[#8a6b00]">*</span>
                        </label>
                        {billingAddress.country === 'United States' ? (
                          <select
                            id="billing-state"
                            required
                            autoComplete="billing address-level1"
                            value={billingAddress.state}
                            onChange={(e) => updateBilling('state', e.target.value)}
                            className={`${INPUT_CLASS} ${
                              fieldErrors['billing.state'] ? 'border-red-400' : ''
                            }`}
                          >
                            <option value="">Select state...</option>
                            {US_STATES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            id="billing-state"
                            type="text"
                            required
                            autoComplete="billing address-level1"
                            value={billingAddress.state}
                            onChange={(e) => updateBilling('state', e.target.value)}
                            placeholder="State / Province / Region"
                            className={`${INPUT_CLASS} ${
                              fieldErrors['billing.state'] ? 'border-red-400' : ''
                            }`}
                          />
                        )}
                        {fieldErrors['billing.state'] && (
                          <p className="mt-1 text-[11px] font-semibold text-red-600">
                            {fieldErrors['billing.state']}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="billing-postal"
                          className="block text-xs font-bold text-neutral-700"
                        >
                          Postal / ZIP Code <span className="text-[#8a6b00]">*</span>
                        </label>
                        <input
                          id="billing-postal"
                          type="text"
                          required
                          autoComplete="billing postal-code"
                          value={billingAddress.postalCode}
                          onChange={(e) => updateBilling('postalCode', e.target.value)}
                          placeholder="60601"
                          className={`${INPUT_CLASS} ${
                            fieldErrors['billing.postalCode'] ? 'border-red-400' : ''
                          }`}
                        />
                        {fieldErrors['billing.postalCode'] && (
                          <p className="mt-1 text-[11px] font-semibold text-red-600">
                            {fieldErrors['billing.postalCode']}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="billing-country"
                          className="block text-xs font-bold text-neutral-700"
                        >
                          Country <span className="text-[#8a6b00]">*</span>
                        </label>
                        <select
                          id="billing-country"
                          required
                          autoComplete="billing country-name"
                          value={billingAddress.country}
                          onChange={(e) => updateBilling('country', e.target.value)}
                          className={`${INPUT_CLASS} ${
                            fieldErrors['billing.country'] ? 'border-red-400' : ''
                          }`}
                        >
                          {COUNTRIES.map((country) => (
                            <option key={country} value={country}>
                              {country}
                            </option>
                          ))}
                        </select>
                        {fieldErrors['billing.country'] && (
                          <p className="mt-1 text-[11px] font-semibold text-red-600">
                            {fieldErrors['billing.country']}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </section>

              {/* Section 4: Payment Preference */}
              <section
                aria-labelledby="payment-method-heading"
                className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-7"
              >
                <div className="border-b border-neutral-100 pb-4">
                  <span className="inline-flex items-center rounded-md bg-yellow-50 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#8a6b00] ring-1 ring-inset ring-yellow-200">
                    Section 4 • Payment Method
                  </span>
                  <h2
                    id="payment-method-heading"
                    className="mt-2 text-lg font-black text-neutral-900"
                  >
                    Select Payment Option
                  </h2>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    Choose how you would like to settle this order after VIN fitment lock.
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {PAYMENT_METHODS.map((method) => {
                    const active = paymentMethod === method.id;
                    return (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => {
                          setPaymentMethod(method.id);
                          setFieldErrors((prev) => {
                            const next = { ...prev };
                            Object.keys(next).forEach((k) => {
                              if (k.startsWith('card.')) delete next[k];
                            });
                            return next;
                          });
                        }}
                        className={`flex flex-col justify-between rounded-xl border p-4 text-left transition ${
                          active
                            ? 'border-[#eab308] bg-yellow-50/70 ring-1 ring-[#eab308]'
                            : 'border-neutral-200 bg-neutral-50/60 hover:border-neutral-300 hover:bg-white'
                        }`}
                      >
                        <div>
                          <span
                            className={`inline-block rounded px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                              active
                                ? 'bg-[#facc15] text-neutral-950'
                                : 'bg-neutral-200 text-neutral-700'
                            }`}
                          >
                            {method.badge}
                          </span>
                          <p className="mt-2 text-xs font-extrabold text-neutral-900">
                            {method.title}
                          </p>
                        </div>
                        <p className="mt-1.5 text-[11px] leading-snug text-neutral-500">
                          {method.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Card Details Form */}
                {paymentMethod === 'card' && (
                  <div className="animate-fade-in mt-5 rounded-xl border border-neutral-200 bg-neutral-50/80 p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200/80 pb-3">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-neutral-950 text-xs font-black text-[#facc15]">
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.9"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-4 w-4"
                          >
                            <rect x="2" y="5" width="20" height="14" rx="2" />
                            <line x1="2" y1="10" x2="22" y2="10" />
                          </svg>
                        </span>
                        <div>
                          <h3 className="text-xs font-extrabold text-neutral-900 sm:text-sm">
                            Card Details
                          </h3>
                          <p className="text-[11px] text-neutral-500">
                            Enter your credit or debit card information
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {(['Visa', 'Mastercard', 'American Express', 'Discover'] as const).map(
                          (brand) => {
                            const detected =
                              cardNumber.replace(/\D/g, '').length > 0 &&
                              detectCardBrand(cardNumber.replace(/\D/g, '')) === brand;
                            return (
                              <span
                                key={brand}
                                className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold uppercase transition ${
                                  detected
                                    ? 'border-[#eab308] bg-[#facc15] text-neutral-950 shadow-sm'
                                    : 'border-neutral-200 bg-white text-neutral-500'
                                }`}
                              >
                                {brand === 'American Express' ? 'AMEX' : brand}
                              </span>
                            );
                          }
                        )}
                      </div>
                    </div>

                    <div className="mt-4 space-y-4">
                      <div>
                        <label
                          htmlFor="card-holder-name"
                          className="block text-xs font-bold text-neutral-700"
                        >
                          Name on Card <span className="text-[#8a6b00]">*</span>
                        </label>
                        <input
                          id="card-holder-name"
                          type="text"
                          required
                          autoComplete="cc-name"
                          value={cardholderName}
                          onChange={(e) => {
                            setCardholderName(e.target.value);
                            clearError('card.cardholderName');
                          }}
                          placeholder="Alex Mercer"
                          className={`${INPUT_CLASS} ${
                            fieldErrors['card.cardholderName'] ? 'border-red-400' : ''
                          }`}
                        />
                        {fieldErrors['card.cardholderName'] && (
                          <p className="mt-1 text-[11px] font-semibold text-red-600">
                            {fieldErrors['card.cardholderName']}
                          </p>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center justify-between">
                          <label
                            htmlFor="card-number"
                            className="block text-xs font-bold text-neutral-700"
                          >
                            Card Number <span className="text-[#8a6b00]">*</span>
                          </label>
                          {cardNumber.replace(/\D/g, '').length >= 1 && (
                            <span className="text-[11px] font-extrabold text-[#8a6b00]">
                              {detectCardBrand(cardNumber.replace(/\D/g, ''))}
                            </span>
                          )}
                        </div>
                        <input
                          id="card-number"
                          type="text"
                          inputMode="numeric"
                          required
                          autoComplete="cc-number"
                          maxLength={23}
                          value={cardNumber}
                          onChange={(e) => {
                            setCardNumber(formatCardNumber(e.target.value));
                            clearError('card.cardNumber');
                          }}
                          placeholder="1234 5678 9012 3456"
                          className={`${INPUT_CLASS} font-mono tracking-wider ${
                            fieldErrors['card.cardNumber'] ? 'border-red-400' : ''
                          }`}
                        />
                        {fieldErrors['card.cardNumber'] && (
                          <p className="mt-1 text-[11px] font-semibold text-red-600">
                            {fieldErrors['card.cardNumber']}
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="card-expiry"
                            className="block text-xs font-bold text-neutral-700"
                          >
                            Expiration Date (MM/YY) <span className="text-[#8a6b00]">*</span>
                          </label>
                          <input
                            id="card-expiry"
                            type="text"
                            inputMode="numeric"
                            required
                            autoComplete="cc-exp"
                            maxLength={5}
                            value={cardExpiry}
                            onChange={(e) => {
                              setCardExpiry(formatExpiryInput(e.target.value));
                              clearError('card.expiry');
                            }}
                            placeholder="MM/YY"
                            className={`${INPUT_CLASS} font-mono ${
                              fieldErrors['card.expiry'] ? 'border-red-400' : ''
                            }`}
                          />
                          {fieldErrors['card.expiry'] && (
                            <p className="mt-1 text-[11px] font-semibold text-red-600">
                              {fieldErrors['card.expiry']}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="card-cvv"
                            className="block text-xs font-bold text-neutral-700"
                          >
                            CVV / Security Code <span className="text-[#8a6b00]">*</span>
                          </label>
                          <input
                            id="card-cvv"
                            type="password"
                            inputMode="numeric"
                            required
                            autoComplete="cc-csc"
                            maxLength={4}
                            value={cardCvv}
                            onChange={(e) => {
                              setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4));
                              clearError('card.cvv');
                            }}
                            placeholder="•••"
                            className={`${INPUT_CLASS} font-mono tracking-widest ${
                              fieldErrors['card.cvv'] ? 'border-red-400' : ''
                            }`}
                          />
                          {fieldErrors['card.cvv'] && (
                            <p className="mt-1 text-[11px] font-semibold text-red-600">
                              {fieldErrors['card.cvv']}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-start gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-[11px] text-neutral-600">
                        <span className="mt-0.5 text-emerald-600 font-bold" aria-hidden="true">
                          🔒
                        </span>
                        <span>
                          256-bit TLS protected checkout. For your security, only the card brand, expiration date, and last 4 digits are saved with your order record — full card numbers and CVV codes are never stored.
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {paymentMethod === 'invoice' && (
                  <div className="animate-fade-in mt-5 rounded-xl border border-neutral-200 bg-neutral-50/80 p-4 sm:p-5">
                    <label
                      htmlFor="invoice-po-number"
                      className="block text-xs font-bold text-neutral-700"
                    >
                      Purchase Order (PO) Number{' '}
                      <span className="font-normal text-neutral-400">(Optional)</span>
                    </label>
                    <input
                      id="invoice-po-number"
                      type="text"
                      value={poNumber}
                      onChange={(e) => setPoNumber(e.target.value)}
                      placeholder="e.g. PO-2026-8841"
                      className={INPUT_CLASS}
                    />
                    <p className="mt-2 text-[11px] text-neutral-500">
                      Our commercial accounts desk will email a Net-30 invoice to your billing contact email once VIN fitment is verified.
                    </p>
                  </div>
                )}

                {paymentMethod === 'financing' && (
                  <div className="animate-fade-in mt-5 rounded-xl border border-yellow-200 bg-yellow-50/60 p-4 text-xs text-neutral-700">
                    <p className="font-extrabold text-neutral-900">
                      Flexible Monthly Installment Plan
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-neutral-600">
                      After placing your order, you will receive a secure financing approval link by email with 3, 6, or 12-month options and 0% APR eligibility.
                    </p>
                  </div>
                )}
              </section>
            </div>

            {/* Right 4 Columns: Sticky Order Review & Place Order */}
            <aside className="space-y-5 lg:sticky lg:top-6 lg:col-span-4">
              <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-center justify-between gap-2 border-b border-neutral-100 pb-3">
                  <h2 className="text-lg font-black text-neutral-900">Order Review</h2>
                  <Link href="/cart" className="text-xs font-bold text-[#8a6b00] hover:underline">
                    Edit Cart
                  </Link>
                </div>

                {/* Compact Itemized Cart Preview */}
                <ul className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
                  {items.map((item) => (
                    <li
                      key={item.partId}
                      className="flex gap-3 rounded-xl border border-neutral-100 bg-neutral-50 p-3 text-xs"
                    >
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-neutral-200 bg-white">
                        {item.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.image}
                            alt={item.part}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-xs font-black text-neutral-400">OEM</span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 font-bold text-neutral-900">{item.part}</p>
                        <p className="mt-0.5 text-[11px] text-neutral-500">
                          Qty: {item.quantity} • SKU: {item.sku}
                        </p>
                        {item.vin && <p className="mt-0.5 truncate font-mono text-[10px] font-bold text-emerald-700">VIN: {item.vin}</p>}
                      </div>
                      <div className="shrink-0 text-right font-extrabold tabular-nums text-neutral-900">
                        ${item.lineSubtotal.toFixed(2)}
                      </div>
                    </li>
                  ))}
                </ul>

                {/* Pricing Breakdown */}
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
                    <dt>Premium Labor Warranty</dt>
                    <dd className="font-bold tabular-nums text-neutral-900">
                      ${summary.premiumLaborWarrantyCost.toFixed(2)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between text-neutral-600">
                    <dt>Liftgate Delivery</dt>
                    <dd className="font-bold tabular-nums text-neutral-900">${summary.liftgateCost.toFixed(2)}</dd>
                  </div>
                  <div className="flex items-center justify-between text-neutral-600">
                    <dt>
                      Freight (
                      {cart?.shippingType === 'residential' ? 'Residential' : 'Commercial'})
                    </dt>
                    <dd className="font-bold tabular-nums text-neutral-900">
                      {summary.shippingCost === 0 ? (
                        <span className="text-emerald-600">FREE</span>
                      ) : (
                        `$${summary.shippingCost.toFixed(2)}`
                      )}
                    </dd>
                  </div>

                  <div className="flex items-baseline justify-between border-t border-neutral-200 pt-3 text-base">
                    <dt className="font-black text-neutral-900">Total Due</dt>
                    <dd className="text-xl font-black tabular-nums text-[#8a6b00]">
                      ${summary.grandTotal.toFixed(2)}
                    </dd>
                  </div>
                </dl>

                <button
                  type="submit"
                  disabled={isSubmitting || isUpdatingShipping}
                  className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#facc15] px-5 text-xs font-extrabold uppercase tracking-wide text-neutral-950 shadow-sm transition-all duration-200 hover:bg-[#eab308] active:scale-[0.99] disabled:opacity-60"
                >
                  {isSubmitting && <CheckoutSpinner className="h-4 w-4 text-neutral-950" />}
                  {isSubmitting
                    ? 'Processing Order...'
                    : `Place Order • $${summary.grandTotal.toFixed(2)}`}
                </button>

                <p className="mt-3 text-center text-[11px] leading-relaxed text-neutral-500">
                  By placing this order, you agree to our{' '}
                  <Link href="/terms-and-conditions" className="font-semibold underline">
                    Terms &amp; Conditions
                  </Link>{' '}
                  and{' '}
                  <Link href="/shipping-delivery-policy" className="font-semibold underline">
                    Shipping Policy
                  </Link>
                  .
                </p>
              </div>

              {/* Specialist Desk */}
              <div className="rounded-2xl bg-neutral-950 p-5 text-white shadow-sm">
                <span className="inline-block rounded bg-[#facc15] px-2 py-0.5 text-[10px] font-black uppercase text-neutral-950">
                  Secure Freight Dispatch
                </span>
                <h3 className="mt-2 text-sm font-black">
                  Questions About Commercial or Residential Freight?
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-neutral-300">
                  Our parts specialists verify your VIN and coordinate liftgate or repair-shop delivery windows prior to dispatch.
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/10 px-3.5 py-2.5 text-xs">
                  <span className="text-neutral-300">24/7 Dispatch Desk:</span>
                  <a
                    href="tel:+18001234567890"
                    className="font-extrabold text-[#facc15] hover:underline"
                  >
                    (800) 1234 5678 90
                  </a>
                </div>
              </div>
            </aside>
          </form>
        )}
      </div>
    </main>
  );
}
