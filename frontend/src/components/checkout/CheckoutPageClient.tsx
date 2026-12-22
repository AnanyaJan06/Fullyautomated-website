'use client';

import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { cartService } from '@/services/cart.service';
import { authService } from '@/services/auth.service';
import { orderService } from '@/services/order.service';
import type { PayPalCheckoutPayload } from '@/services/paypal.service';
import { PayPalCheckoutButtons } from '@/components/checkout/PayPalCheckoutButtons';
import {
  AUTOMOBILIC_EASE,
  AnimatedPrice,
  FIELD_CLASS,
  IconCheck,
  IconCreditCard,
  IconLock,
  IconMapPin,
  IconPhone,
  IconPrinter,
  IconReceipt,
  IconSpinner,
  IconTruck,
  IconUser,
  LiveCardPreview,
  SectionCard,
  TEXTAREA_CLASS,
} from '@/components/order/OrderCheckoutUI';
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
    id: 'paypal',
    title: 'PayPal',
    subtitle: 'PayPal balance, Pay Later, or card via PayPal Buyer Protection',
    badge: 'Instant Verified',
  },
  {
    id: 'card',
    title: 'Credit / Debit Card',
    subtitle: 'Visa, MasterCard, Amex & Discover — verified at dispatch',
    badge: 'Direct Card',
  },
  {
    id: 'invoice',
    title: 'Commercial Invoice',
    subtitle: 'Net-30 billing for verified repair shops & fleet accounts',
    badge: 'Shops & Fleets',
  },
  {
    id: 'financing',
    title: 'Monthly Financing',
    subtitle: 'Split engine & transmission purchases into monthly plans',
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

function isAddressComplete(addr: AddressDetails): boolean {
  return (
    Boolean(addr.firstName.trim()) &&
    Boolean(addr.lastName.trim()) &&
    EMAIL_REGEX.test(addr.email.trim()) &&
    addr.phone.replace(/\D/g, '').length >= 7 &&
    addr.addressLine1.trim().length >= 3 &&
    Boolean(addr.city.trim()) &&
    Boolean(addr.state.trim()) &&
    addr.postalCode.trim().length >= 3 &&
    Boolean(addr.country.trim())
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
            <div className="h-5 w-48 rounded skeleton-shimmer" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="h-11 rounded-xl skeleton-shimmer" />
              <div className="h-11 rounded-xl skeleton-shimmer" />
              <div className="h-11 rounded-xl skeleton-shimmer" />
              <div className="h-11 rounded-xl skeleton-shimmer" />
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

export function CheckoutPageClient({
  embedded = false,
  paymentOnly = false,
  onBackToCart,
  onCartChange,
  onCheckoutComplete,
  onSubmittingChange,
}: {
  embedded?: boolean;
  paymentOnly?: boolean;
  onBackToCart?: () => void;
  onCartChange?: (cart: CartData) => void;
  onCheckoutComplete?: () => void;
  onSubmittingChange?: (isSubmitting: boolean) => void;
} = {}) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [cart, setCart] = useState<CartData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdatingShipping, setIsUpdatingShipping] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirmedOrder, setConfirmedOrder] = useState<OrderData | null>(null);

  function handleBackToCartClick(event: MouseEvent<HTMLAnchorElement>) {
    if (!onBackToCart) return;
    event.preventDefault();
    onBackToCart();
  }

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

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('paypal');
  const [cardholderName, setCardholderName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [isCvvFocused, setIsCvvFocused] = useState(false);
  const [poNumber, setPoNumber] = useState('');
  const [showShippingContinue, setShowShippingContinue] = useState(false);
  const [showBillingContinue, setShowBillingContinue] = useState(false);
  const contactPrefillRef = useRef(false);

  useEffect(() => {
    const storedUser = authService.getStoredUser();
    const userNames = splitFullName(storedUser?.fullName);
    const restoreSavedCheckout = () => {
      if (!paymentOnly) return;
      const savedCheckout = sessionStorage.getItem('automobilic-checkout-details');
      if (!savedCheckout) {
        router.replace('/cart');
        return;
      }
      try {
        const payload = JSON.parse(savedCheckout) as PayPalCheckoutPayload;
        setCustomer(payload.customer);
        setShippingAddress(payload.shippingAddress);
        setBillingSameAsShipping(payload.billingSameAsShipping);
        setBillingAddress(payload.billingAddress || { ...EMPTY_ADDRESS });
        setCardholderName(`${payload.customer.firstName} ${payload.customer.lastName}`.trim());
      } catch {
        router.replace('/cart');
      }
    };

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
    restoreSavedCheckout();

    setIsLoading(true);
    cartService
      .getCart()
      .then((freshCart) => {
        setCart(freshCart);
        hydrateFromCart(freshCart);
        restoreSavedCheckout();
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
  }, [paymentOnly, router]);

  useEffect(() => {
    if (cart && onCartChange) onCartChange(cart);
  }, [cart, onCartChange]);

  useEffect(() => {
    onSubmittingChange?.(isSubmitting);
  }, [isSubmitting, onSubmittingChange]);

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
      setErrorMsg(
        paymentOnly
          ? 'Please complete all required highlighted fields before placing your order.'
          : 'Please complete all required highlighted fields before continuing to payment.'
      );
      window.scrollTo({ top: 180, behavior: 'smooth' });
      return false;
    }
    return true;
  }

  function buildNormalizedPayPalPayload(): PayPalCheckoutPayload {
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

    return {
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
      shippingType: cart?.shippingType || 'commercial',
    };
  }

  function handlePayPalOrderConfirmed(result: { order: OrderData; cart: CartData }) {
    setCart(result.cart);
    setConfirmedOrder(result.order);
    sessionStorage.removeItem('automobilic-checkout-details');
    onCheckoutComplete?.();
    setErrorMsg('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handlePlaceOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!cart || cart.items.length === 0) return;

    setErrorMsg('');
    if (!validateCheckoutForm()) return;

    if (!paymentOnly) {
      sessionStorage.setItem(
        'automobilic-checkout-details',
        JSON.stringify(buildNormalizedPayPalPayload())
      );
      router.push('/payment');
      return;
    }

    if (paymentMethod === 'paypal') {
      document
        .getElementById('paypal-payment-panel')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setIsSubmitting(true);
    try {
      const basePayload = buildNormalizedPayPalPayload();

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
        ...basePayload,
        premiumLaborWarranty: cart.premiumLaborWarranty === true,
        liftgateRequired: cart.liftgateRequired === true,
        paymentMethod,
        paymentDetails,
      });

      // Clear sensitive card inputs immediately after submission
      setCardNumber('');
      setCardExpiry('');
      setCardCvv('');
      setIsCvvFocused(false);

      setCart(result.cart);
      setConfirmedOrder(result.order);
      sessionStorage.removeItem('automobilic-checkout-details');
      onCheckoutComplete?.();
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

  // Real-time section readiness calculations
  const contactComplete =
    Boolean(customer.firstName.trim()) &&
    Boolean(customer.lastName.trim()) &&
    EMAIL_REGEX.test(customer.email.trim()) &&
    customer.phone.replace(/\D/g, '').length >= 7;

  useEffect(() => {
    if (!contactComplete) {
      setShowShippingContinue(false);
      return;
    }

    setShowShippingContinue(true);
    const hideAfterScroll = () => {
      const shippingTop = document.getElementById('shipping-address-heading')?.getBoundingClientRect().top;
      if (shippingTop !== undefined && shippingTop < window.innerHeight * 0.82) {
        setShowShippingContinue(false);
      }
    };
    window.addEventListener('scroll', hideAfterScroll, { passive: true });
    return () => window.removeEventListener('scroll', hideAfterScroll);
  }, [contactComplete]);

  useEffect(() => {
    if (paymentOnly || !contactComplete || contactPrefillRef.current) return;
    contactPrefillRef.current = true;
    const contactValues = {
      firstName: customer.firstName.trim(),
      lastName: customer.lastName.trim(),
      companyName: customer.companyName?.trim() || '',
      email: customer.email.trim(),
      phone: customer.phone.trim(),
    };
    setShippingAddress((previous) => ({ ...previous, ...contactValues }));
    setBillingAddress((previous) => ({ ...previous, ...contactValues }));
  }, [
    contactComplete,
    customer.companyName,
    customer.email,
    customer.firstName,
    customer.lastName,
    customer.phone,
    paymentOnly,
  ]);

  const shippingComplete = isAddressComplete(shippingAddress);

  useEffect(() => {
    if (!shippingComplete) {
      setShowBillingContinue(false);
      return;
    }

    setShowBillingContinue(true);
    const hideAfterScroll = () => {
      const billingTop = document.getElementById('billing-address-heading')?.getBoundingClientRect().top;
      if (billingTop !== undefined && billingTop < window.innerHeight * 0.82) {
        setShowBillingContinue(false);
      }
    };
    window.addEventListener('scroll', hideAfterScroll, { passive: true });
    return () => window.removeEventListener('scroll', hideAfterScroll);
  }, [shippingComplete]);

  const billingComplete = billingSameAsShipping
    ? shippingComplete
    : isAddressComplete(billingAddress);

  const cardDigits = cardNumber.replace(/\D/g, '');
  const detectedBrand = detectCardBrand(cardDigits);
  const cardExpiryMatch = cardExpiry.trim().match(/^(\d{2})\/(\d{2})$/);
  const cardExpiryValid = (() => {
    if (!cardExpiryMatch) return false;
    const m = Number(cardExpiryMatch[1]);
    const y = 2000 + Number(cardExpiryMatch[2]);
    const now = new Date();
    return (
      m >= 1 &&
      m <= 12 &&
      (y > now.getFullYear() || (y === now.getFullYear() && m >= now.getMonth() + 1))
    );
  })();

  const paymentComplete =
    paymentMethod !== 'card'
      ? true
      : cardholderName.trim().length >= 2 &&
        cardDigits.length >= 13 &&
        passesLuhnCheck(cardDigits) &&
        cardExpiryValid &&
        cardCvv.replace(/\D/g, '').length >= (detectedBrand === 'American Express' ? 4 : 3);

  const completedSectionsCount = paymentOnly
    ? Number(paymentComplete)
    : [contactComplete, shippingComplete, billingComplete].filter(Boolean).length;
  const totalSectionsCount = paymentOnly ? 1 : 3;
  const PageContainer = embedded ? 'div' : 'main';

  return (
    <PageContainer className={embedded ? 'w-full' : 'min-h-screen bg-neutral-50 pb-20'}>
      <div className={embedded ? 'w-full' : 'mx-auto max-w-[1440px] px-4 pt-6 sm:px-6 lg:px-8'}>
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

        {/* Celebratory Order Confirmation Screen */}
        {confirmedOrder ? (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: AUTOMOBILIC_EASE }}
            className="space-y-6"
          >
            <div className="relative overflow-hidden rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm sm:p-9">
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-[#facc15] to-emerald-500"
              />

              <div className="flex flex-col justify-between gap-5 border-b border-neutral-200 pb-6 sm:flex-row sm:items-center">
                <div className="flex items-start gap-4">
                  <div className="relative flex h-13 w-13 shrink-0 items-center justify-center">
                    {!reduceMotion && (
                      <motion.span
                        aria-hidden="true"
                        initial={{ scale: 0.8, opacity: 0.65 }}
                        animate={{ scale: 1.55, opacity: 0 }}
                        transition={{ duration: 1.2, ease: 'easeOut' }}
                        className="absolute inset-0 rounded-full bg-emerald-400"
                      />
                    )}
                    <motion.span
                      initial={reduceMotion ? false : { scale: 0.6, rotate: -15 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ duration: 0.45, ease: AUTOMOBILIC_EASE }}
                      className="relative flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white shadow-md"
                    >
                      <IconCheck className="h-6 w-6" />
                    </motion.span>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-800">
                        Order {confirmedOrder.status} • Fitment Queued
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider ${
                          confirmedOrder.paymentStatus === 'paid'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-yellow-100 text-[#8a6b00]'
                        }`}
                      >
                        Payment: {confirmedOrder.paymentStatus}
                      </span>
                    </div>
                    <h2 className="mt-1.5 text-xl font-black tracking-tight text-neutral-900 sm:text-2xl">
                      Thank you, {confirmedOrder.customer.firstName} {confirmedOrder.customer.lastName}!
                    </h2>
                    <p className="mt-1 text-xs text-neutral-500">
                      Order{' '}
                      <strong className="font-mono font-extrabold text-neutral-950">
                        #{confirmedOrder.orderNumber}
                      </strong>{' '}
                      • Placed on {new Date(confirmedOrder.createdAt).toLocaleString()} • Receipt sent to{' '}
                      <strong className="text-neutral-800">{confirmedOrder.customer.email}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5 print:hidden">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-xs font-extrabold text-neutral-800 transition hover:border-neutral-950 hover:bg-neutral-50"
                  >
                    <IconPrinter className="h-4 w-4" />
                    <span>Print Receipt</span>
                  </button>
                  <Link
                    href="/cart" onClick={handleBackToCartClick}
                    className="inline-flex items-center justify-center rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-xs font-extrabold text-neutral-900 transition hover:border-neutral-950"
                  >
                    View &amp; Track Orders
                  </Link>
                  <Link
                    href="/parts"
                    className="inline-flex items-center justify-center rounded-xl bg-[#facc15] px-5 py-2.5 text-xs font-extrabold text-neutral-950 shadow-sm transition hover:bg-[#eab308]"
                  >
                    Continue Shopping →
                  </Link>
                </div>
              </div>

              {/* Staggered Customer, Shipping & Billing Summary Cards */}
              <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
                {[
                  {
                    label: 'Customer Details',
                    icon: <IconUser className="h-4 w-4 text-[#8a6b00]" />,
                    content: (
                      <>
                        <p className="mt-2 font-bold text-neutral-900">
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
                      </>
                    ),
                  },
                  {
                    label: 'Shipping Address',
                    icon: <IconMapPin className="h-4 w-4 text-[#8a6b00]" />,
                    content: (
                      <>
                        <p className="mt-2 font-bold text-neutral-900">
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
                          {confirmedOrder.shippingAddress.city},{' '}
                          {confirmedOrder.shippingAddress.state}{' '}
                          {confirmedOrder.shippingAddress.postalCode}
                        </p>
                        <p className="text-neutral-600">{confirmedOrder.shippingAddress.country}</p>
                        <p className="mt-1 text-neutral-500">
                          Tel: {confirmedOrder.shippingAddress.phone}
                        </p>
                      </>
                    ),
                  },
                  {
                    label: 'Billing Address',
                    icon: <IconReceipt className="h-4 w-4 text-[#8a6b00]" />,
                    content: (
                      <>
                        <p className="mt-2 font-bold text-neutral-900">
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
                          {confirmedOrder.billingAddress.city},{' '}
                          {confirmedOrder.billingAddress.state}{' '}
                          {confirmedOrder.billingAddress.postalCode}
                        </p>
                        <p className="text-neutral-600">{confirmedOrder.billingAddress.country}</p>
                        <p className="mt-1 text-neutral-500">
                          {confirmedOrder.billingAddress.email} •{' '}
                          {confirmedOrder.billingAddress.phone}
                        </p>
                      </>
                    ),
                  },
                ].map((card, idx) => (
                  <motion.div
                    key={card.label}
                    initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: 0.1 + idx * 0.06, ease: AUTOMOBILIC_EASE }}
                    className="rounded-xl border border-neutral-200/90 bg-neutral-50/80 p-4 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      {card.icon}
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#8a6b00]">
                        {card.label}
                      </span>
                    </div>
                    {card.content}
                  </motion.div>
                ))}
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
                      className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 text-xs"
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
                      <p className="mt-1.5 font-extrabold tabular-nums text-[#8a6b00]">
                        Qty: {item.quantity} • ${item.lineSubtotal.toFixed(2)}
                      </p>
                      {item.vin && (
                        <p className="mt-1 font-mono text-[11px] font-bold text-emerald-700">
                          VIN: {item.vin}
                        </p>
                      )}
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
                  {confirmedOrder.paymentMethod === 'paypal' &&
                    confirmedOrder.paymentDetails?.paypalCaptureId && (
                      <span className="ml-1 font-mono font-bold text-emerald-800">
                        (PayPal Txn #{confirmedOrder.paymentDetails.paypalCaptureId}
                        {confirmedOrder.paymentDetails.paypalPayerEmail
                          ? ` • ${confirmedOrder.paymentDetails.paypalPayerEmail}`
                          : ''}
                        )
                      </span>
                    )}
                  {confirmedOrder.paymentMethod === 'card' &&
                    confirmedOrder.paymentDetails?.cardLast4 && (
                      <span className="ml-1 font-mono font-bold text-neutral-950">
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
                      <span className="ml-1 font-mono font-bold text-neutral-950">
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
          </motion.div>
        ) : isLoading && items.length === 0 ? (
          <CheckoutSkeleton />
        ) : items.length === 0 ? (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: AUTOMOBILIC_EASE }}
            className="rounded-2xl border border-neutral-200 bg-white p-10 text-center shadow-sm sm:p-16"
          >
            <h2 className="text-xl font-black tracking-tight text-neutral-900 sm:text-2xl">
              No items ready for checkout
            </h2>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-neutral-500 sm:text-sm">
              Your cart is currently empty. Add auto parts from our catalog or review your order page first.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/parts"
                className="inline-flex items-center rounded-xl bg-[#facc15] px-6 py-3 text-xs font-extrabold text-neutral-950 shadow-sm transition hover:-translate-y-0.5 hover:bg-[#eab308]"
              >
                Browse Auto Parts →
              </Link>
              <Link
                href="/cart" onClick={handleBackToCartClick}
                className="inline-flex items-center rounded-xl border border-neutral-300 bg-white px-6 py-3 text-xs font-extrabold text-neutral-800 transition hover:border-neutral-950"
              >
                Return to Order Page
              </Link>
            </div>
          </motion.div>
        ) : paymentOnly ? (
          <form onSubmit={handlePlaceOrder} noValidate className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-6 pb-12 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-8">
              <section aria-labelledby="payment-order-details" className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-neutral-100 bg-neutral-50/70 px-5 py-4 sm:px-7">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#8a6b00]">Automobilic order</p>
                    <h2 id="payment-order-details" className="mt-1 text-lg font-black tracking-tight text-neutral-950">Order summary</h2>
                  </div>
                  <span className="rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-bold text-neutral-700">
                    {summary.totalQuantity} {summary.totalQuantity === 1 ? 'item' : 'items'}
                  </span>
                </div>
                <ul className="divide-y divide-neutral-100 px-5 sm:px-7">
                  {items.map((item) => (
                    <li key={item.partId} className="flex items-center gap-4 py-4">
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50">
                        {item.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={item.image} alt={item.part} className="h-full w-full object-cover" />
                        ) : (
                          <span className="text-xs font-black text-neutral-400">PART</span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-bold leading-snug text-neutral-900">{item.part}</h3>
                        <p className="mt-1 text-xs text-neutral-500">SKU {item.sku} · Quantity {item.quantity}</p>
                        {item.vin && <p className="mt-1 truncate text-xs font-medium text-emerald-700">Vehicle VIN: {item.vin}</p>}
                      </div>
                      <p className="shrink-0 text-sm font-extrabold tabular-nums text-neutral-950">${item.lineSubtotal.toFixed(2)}</p>
                    </li>
                  ))}
                </ul>
                <dl className="space-y-3 border-t border-neutral-100 bg-neutral-50/50 px-5 py-5 text-sm sm:px-7">
                  <div className="flex justify-between gap-4 text-neutral-600"><dt>Parts Subtotal ({summary.totalQuantity} items)</dt><dd className="font-bold tabular-nums text-neutral-950"><AnimatedPrice value={summary.partsSubtotal} /></dd></div>
                  <div className="flex justify-between gap-4 text-neutral-600"><dt>Core Deposit / Exchange Fee</dt><dd className="font-bold tabular-nums text-emerald-700">$0.00 (Waived)</dd></div>
                  <div className="flex justify-between gap-4 text-neutral-600"><dt>Premium Labor Warranty</dt><dd className="font-bold tabular-nums text-neutral-950"><AnimatedPrice value={summary.premiumLaborWarrantyCost} /></dd></div>
                  <div className="flex justify-between gap-4 text-neutral-600"><dt>Liftgate Delivery</dt><dd className="font-bold tabular-nums text-neutral-950"><AnimatedPrice value={summary.liftgateCost} /></dd></div>
                  <div className="flex justify-between gap-4 text-neutral-600"><dt className="inline-flex items-center gap-2"><IconTruck className="h-4 w-4 text-neutral-400" /> Freight ({cart?.shippingType === 'residential' ? 'Residential' : 'Commercial'})</dt><dd className="font-bold tabular-nums text-neutral-950">{summary.shippingCost === 0 ? 'FREE' : <AnimatedPrice value={summary.shippingCost} />}</dd></div>
                  <div className="mt-1 flex items-center justify-between gap-4 border-t border-neutral-200 pt-4">
                    <dt className="text-base font-black text-neutral-950">Total Due</dt>
                    <dd className="text-2xl font-black tabular-nums tracking-tight text-[#8a6b00] sm:text-3xl"><AnimatedPrice value={summary.grandTotal} /></dd>
                  </div>
                </dl>
              </section>

              <section aria-label="PayPal payment options" className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-7">
                <PayPalCheckoutButtons
                  disabled={isUpdatingShipping}
                  validateForm={validateCheckoutForm}
                  buildPayload={buildNormalizedPayPalPayload}
                  onOrderConfirmed={handlePayPalOrderConfirmed}
                  onError={(msg) => setErrorMsg(msg)}
                  onProcessingChange={setIsSubmitting}
                />
                <p className="mt-4 text-center text-xs leading-relaxed text-neutral-500">
                  By completing your purchase, you agree to our{' '}
                  <Link href="/terms-and-conditions" className="font-semibold text-neutral-700 underline underline-offset-2">Terms &amp; Conditions</Link>{' '}
                  and <Link href="/shipping-delivery-policy" className="font-semibold text-neutral-700 underline underline-offset-2">Shipping Policy</Link>.
                </p>
              </section>
            </div>

            <aside aria-label="Customer and delivery details" className="space-y-5 lg:sticky lg:top-6 lg:col-span-4">
              <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-center gap-3 border-b border-neutral-100 pb-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-yellow-50 text-[#8a6b00]"><IconUser className="h-5 w-5" /></span>
                  <div><p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-neutral-500">For your receipt and updates</p><h2 className="mt-0.5 text-base font-black text-neutral-950">Customer details</h2></div>
                </div>
                <div className="space-y-3.5 pt-4">
                  <div>
                    <label htmlFor="payment-customer-email" className="mb-1.5 block text-xs font-bold text-neutral-700">Email <span className="text-[#8a6b00]">*</span></label>
                    <input id="payment-customer-email" type="email" required autoComplete="email" value={customer.email} onChange={(event) => { updateCustomer('email', event.target.value); updateShipping('email', event.target.value); }} className={`${FIELD_CLASS} ${fieldErrors['customer.email'] || fieldErrors['shipping.email'] ? 'border-red-400 focus:border-red-500 focus:ring-red-200' : ''}`} />
                    {(fieldErrors['customer.email'] || fieldErrors['shipping.email']) && <p className="mt-1 text-[11px] font-semibold text-red-600">{fieldErrors['customer.email'] || fieldErrors['shipping.email']}</p>}
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="payment-customer-first" className="mb-1.5 block text-xs font-bold text-neutral-700">First name <span className="text-[#8a6b00]">*</span></label>
                      <input id="payment-customer-first" type="text" required autoComplete="given-name" value={customer.firstName} onChange={(event) => { updateCustomer('firstName', event.target.value); updateShipping('firstName', event.target.value); }} className={`${FIELD_CLASS} ${fieldErrors['customer.firstName'] || fieldErrors['shipping.firstName'] ? 'border-red-400 focus:border-red-500 focus:ring-red-200' : ''}`} />
                      {(fieldErrors['customer.firstName'] || fieldErrors['shipping.firstName']) && <p className="mt-1 text-[11px] font-semibold text-red-600">{fieldErrors['customer.firstName'] || fieldErrors['shipping.firstName']}</p>}
                    </div>
                    <div>
                      <label htmlFor="payment-customer-last" className="mb-1.5 block text-xs font-bold text-neutral-700">Last name <span className="text-[#8a6b00]">*</span></label>
                      <input id="payment-customer-last" type="text" required autoComplete="family-name" value={customer.lastName} onChange={(event) => { updateCustomer('lastName', event.target.value); updateShipping('lastName', event.target.value); }} className={`${FIELD_CLASS} ${fieldErrors['customer.lastName'] || fieldErrors['shipping.lastName'] ? 'border-red-400 focus:border-red-500 focus:ring-red-200' : ''}`} />
                      {(fieldErrors['customer.lastName'] || fieldErrors['shipping.lastName']) && <p className="mt-1 text-[11px] font-semibold text-red-600">{fieldErrors['customer.lastName'] || fieldErrors['shipping.lastName']}</p>}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="payment-customer-phone" className="mb-1.5 block text-xs font-bold text-neutral-700">Phone <span className="text-[#8a6b00]">*</span></label>
                    <input id="payment-customer-phone" type="tel" required autoComplete="tel" value={customer.phone} onChange={(event) => { updateCustomer('phone', event.target.value); updateShipping('phone', event.target.value); }} className={`${FIELD_CLASS} ${fieldErrors['customer.phone'] || fieldErrors['shipping.phone'] ? 'border-red-400 focus:border-red-500 focus:ring-red-200' : ''}`} />
                    {(fieldErrors['customer.phone'] || fieldErrors['shipping.phone']) && <p className="mt-1 text-[11px] font-semibold text-red-600">{fieldErrors['customer.phone'] || fieldErrors['shipping.phone']}</p>}
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-center gap-3 border-b border-neutral-100 pb-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-yellow-50 text-[#8a6b00]"><IconMapPin className="h-5 w-5" /></span>
                  <div><p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-neutral-500">Where your order will arrive</p><h2 className="mt-0.5 text-base font-black text-neutral-950">Delivery details</h2></div>
                </div>
                <div className="space-y-3.5 pt-4">
                  <div>
                    <label htmlFor="payment-shipping-country" className="mb-1.5 block text-xs font-bold text-neutral-700">Country / Region <span className="text-[#8a6b00]">*</span></label>
                    <select id="payment-shipping-country" required autoComplete="shipping country-name" value={shippingAddress.country} onChange={(event) => updateShipping('country', event.target.value)} className={`${FIELD_CLASS} ${fieldErrors['shipping.country'] ? 'border-red-400 focus:border-red-500 focus:ring-red-200' : ''}`}>
                      {COUNTRIES.map((country) => <option key={country} value={country}>{country}</option>)}
                    </select>
                    {fieldErrors['shipping.country'] && <p className="mt-1 text-[11px] font-semibold text-red-600">{fieldErrors['shipping.country']}</p>}
                  </div>
                  <div>
                    <label htmlFor="payment-shipping-address1" className="mb-1.5 block text-xs font-bold text-neutral-700">Address <span className="text-[#8a6b00]">*</span></label>
                    <input id="payment-shipping-address1" type="text" required autoComplete="shipping address-line1" value={shippingAddress.addressLine1} onChange={(event) => updateShipping('addressLine1', event.target.value)} className={`${FIELD_CLASS} ${fieldErrors['shipping.addressLine1'] ? 'border-red-400 focus:border-red-500 focus:ring-red-200' : ''}`} />
                    {fieldErrors['shipping.addressLine1'] && <p className="mt-1 text-[11px] font-semibold text-red-600">{fieldErrors['shipping.addressLine1']}</p>}
                  </div>
                  <div>
                    <label htmlFor="payment-shipping-address2" className="mb-1.5 block text-xs font-bold text-neutral-700">Apartment, suite, etc. <span className="font-normal text-neutral-400">(optional)</span></label>
                    <input id="payment-shipping-address2" type="text" autoComplete="shipping address-line2" value={shippingAddress.addressLine2 || ''} onChange={(event) => updateShipping('addressLine2', event.target.value)} className={FIELD_CLASS} />
                  </div>
                  <div>
                    <label htmlFor="payment-shipping-city" className="mb-1.5 block text-xs font-bold text-neutral-700">City <span className="text-[#8a6b00]">*</span></label>
                    <input id="payment-shipping-city" type="text" required autoComplete="shipping address-level2" value={shippingAddress.city} onChange={(event) => updateShipping('city', event.target.value)} className={`${FIELD_CLASS} ${fieldErrors['shipping.city'] ? 'border-red-400 focus:border-red-500 focus:ring-red-200' : ''}`} />
                    {fieldErrors['shipping.city'] && <p className="mt-1 text-[11px] font-semibold text-red-600">{fieldErrors['shipping.city']}</p>}
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="payment-shipping-state" className="mb-1.5 block text-xs font-bold text-neutral-700">Region / State <span className="text-[#8a6b00]">*</span></label>
                      {shippingAddress.country === 'United States' ? (
                        <select id="payment-shipping-state" required autoComplete="shipping address-level1" value={shippingAddress.state} onChange={(event) => updateShipping('state', event.target.value)} className={`${FIELD_CLASS} ${fieldErrors['shipping.state'] ? 'border-red-400 focus:border-red-500 focus:ring-red-200' : ''}`}>
                          <option value="">Select state</option>
                          {US_STATES.map((state) => <option key={state} value={state}>{state}</option>)}
                        </select>
                      ) : (
                        <input id="payment-shipping-state" type="text" required autoComplete="shipping address-level1" value={shippingAddress.state} onChange={(event) => updateShipping('state', event.target.value)} className={`${FIELD_CLASS} ${fieldErrors['shipping.state'] ? 'border-red-400 focus:border-red-500 focus:ring-red-200' : ''}`} />
                      )}
                      {fieldErrors['shipping.state'] && <p className="mt-1 text-[11px] font-semibold text-red-600">{fieldErrors['shipping.state']}</p>}
                    </div>
                    <div>
                      <label htmlFor="payment-shipping-postal" className="mb-1.5 block text-xs font-bold text-neutral-700">ZIP / Postal code <span className="text-[#8a6b00]">*</span></label>
                      <input id="payment-shipping-postal" type="text" required autoComplete="shipping postal-code" value={shippingAddress.postalCode} onChange={(event) => updateShipping('postalCode', event.target.value)} className={`${FIELD_CLASS} ${fieldErrors['shipping.postalCode'] ? 'border-red-400 focus:border-red-500 focus:ring-red-200' : ''}`} />
                      {fieldErrors['shipping.postalCode'] && <p className="mt-1 text-[11px] font-semibold text-red-600">{fieldErrors['shipping.postalCode']}</p>}
                    </div>
                  </div>
                </div>
              </section>
            </aside>
          </form>
        ) : (
          <form
            id={embedded ? 'embedded-checkout-form' : undefined}
            onSubmit={handlePlaceOrder}
            noValidate
            className={`grid grid-cols-1 gap-8 lg:items-start ${embedded ? 'lg:grid-cols-1' : 'lg:grid-cols-12'}`}
          >
            {/* Left 8 Columns: Contact, Shipping Address, Billing Address, Payment */}
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.42, ease: AUTOMOBILIC_EASE }}
              className={`space-y-6 ${embedded ? 'lg:col-span-1' : 'lg:col-span-8'}`}
            >
              {!paymentOnly && <>
              <div className="relative z-20">
              {/* Section 1: Customer & Contact Details */}
              <SectionCard
                headingId="checkout-contact-heading"
                title="Contact Information"
                isComplete={false}
                delay={0.04}
                minimalHeader
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                      className={`${FIELD_CLASS} ${
                        fieldErrors['customer.firstName']
                          ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                          : ''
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
                      className={`${FIELD_CLASS} ${
                        fieldErrors['customer.lastName']
                          ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                          : ''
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
                      className={`${FIELD_CLASS} ${
                        fieldErrors['customer.email']
                          ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                          : ''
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
                      className={`${FIELD_CLASS} ${
                        fieldErrors['customer.phone']
                          ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                          : ''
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
                      className={FIELD_CLASS}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-cust-company"
                      className="block text-xs font-bold text-neutral-700"
                    >
                      Garage Name{' '}
                      <span className="font-normal text-neutral-400">(Optional)</span>
                    </label>
                    <input
                      id="checkout-cust-company"
                      type="text"
                      autoComplete="organization"
                      value={customer.companyName || ''}
                      onChange={(e) => updateCustomer('companyName', e.target.value)}
                      placeholder="e.g. Mercer Auto Garage"
                      className={FIELD_CLASS}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="checkout-delivery-instructions"
                      className="block text-xs font-bold text-neutral-700"
                    >
                      Delivery Instructions{' '}
                      <span className="font-normal text-neutral-400">(Optional)</span>
                    </label>
                    <textarea
                      id="checkout-delivery-instructions"
                      rows={2}
                      value={shippingAddress.deliveryInstructions || ''}
                      onChange={(event) => updateShipping('deliveryInstructions', event.target.value)}
                      placeholder="Gate code, dock hours, or preferred delivery notes"
                      className={TEXTAREA_CLASS}
                    />
                  </div>
                </div>

              </SectionCard>
              <AnimatePresence initial={false}>
                {contactComplete && showShippingContinue && (
                  <motion.div
                    initial={reduceMotion ? false : { opacity: 0, y: -18 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0, y: -12, scale: 0.96 }}
                    transition={{ duration: 0.48, ease: AUTOMOBILIC_EASE }}
                    className="pointer-events-none absolute left-0 right-0 top-full z-30 flex -translate-y-1/2 justify-center"
                  >
                    <motion.button
                      type="button"
                      whileHover={reduceMotion ? undefined : { y: 1 }}
                      whileTap={reduceMotion ? undefined : { scale: 0.98 }}
                      onClick={() => {
                        setShowShippingContinue(false);
                        document.getElementById('shipping-address-heading')?.scrollIntoView({
                          behavior: reduceMotion ? 'auto' : 'smooth',
                          block: 'start',
                        });
                      }}
                      className="pointer-events-auto relative isolate inline-flex h-8 items-center gap-1.5 overflow-visible rounded-lg bg-yellow-100 px-3.5 text-[10px] font-extrabold text-neutral-950 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-[#facc15] hover:shadow-md before:pointer-events-none before:absolute before:-inset-1 before:rounded-lg before:border-2 before:border-[#facc15]/70 before:animate-[assistant-pulse_2.6s_ease-out_infinite]"
                    >
                      Shipping
                      <span aria-hidden="true">&#8595;</span>
                    </motion.button>
                  </motion.div>
                )}
              </AnimatePresence>
              </div>



              {/* Section 2: Shipping Address */}
              <div className="relative z-10">
              <SectionCard
                headingId="shipping-address-heading"
                title="Shipping Address"
                isComplete={shippingComplete}
                isLocked={!contactComplete}
                delay={0.1}
                minimalHeader
              >
                {/* Delivery Destination Selector */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label
                    className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3.5 text-xs transition-all ${
                      cart?.shippingType !== 'residential'
                        ? 'border-[#eab308] bg-yellow-50/75 ring-2 ring-[#facc15]/25'
                        : 'border-neutral-200 bg-neutral-50/70 hover:border-neutral-300'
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
                      <div className="flex items-center justify-between gap-2 font-extrabold text-neutral-900">
                        <span>Commercial / Repair Shop</span>
                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-black text-emerald-700">
                          FREE
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-neutral-500">
                        Business address with dock or forklift bay access
                      </p>
                    </div>
                  </label>

                  <label
                    className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3.5 text-xs transition-all ${
                      cart?.shippingType === 'residential'
                        ? 'border-[#eab308] bg-yellow-50/75 ring-2 ring-[#facc15]/25'
                        : 'border-neutral-200 bg-neutral-50/70 hover:border-neutral-300'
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
                      <div className="flex items-center justify-between gap-2 font-extrabold text-neutral-900">
                        <span>Residential Address</span>
                        <span className="tabular-nums">$49.00</span>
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
                        First Name <span className="text-[#8a6b00]">*</span>
                      </label>
                      <input
                        id="shipping-first-name"
                        type="text"
                        required
                        autoComplete="shipping given-name"
                        value={shippingAddress.firstName}
                        onChange={(e) => updateShipping('firstName', e.target.value)}
                        placeholder="Alex"
                        className={`${FIELD_CLASS} ${
                          fieldErrors['shipping.firstName']
                            ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                            : ''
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
                        Last Name <span className="text-[#8a6b00]">*</span>
                      </label>
                      <input
                        id="shipping-last-name"
                        type="text"
                        required
                        autoComplete="shipping family-name"
                        value={shippingAddress.lastName}
                        onChange={(e) => updateShipping('lastName', e.target.value)}
                        placeholder="Mercer"
                        className={`${FIELD_CLASS} ${
                          fieldErrors['shipping.lastName']
                            ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                            : ''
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
                      htmlFor="shipping-email"
                      className="block text-xs font-bold text-neutral-700"
                    >
                      Email Address <span className="text-[#8a6b00]">*</span>
                    </label>
                    <input
                      id="shipping-email"
                      type="email"
                      required
                      autoComplete="shipping email"
                      value={shippingAddress.email}
                      onChange={(e) => updateShipping('email', e.target.value)}
                      placeholder="receiving@example.com"
                      className={`${FIELD_CLASS} ${
                        fieldErrors['shipping.email']
                          ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                          : ''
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
                      htmlFor="shipping-company"
                      className="block text-xs font-bold text-neutral-700"
                    >
                      Business / House Name{' '}
                      <span className="font-normal text-neutral-400">(Optional)</span>
                    </label>
                    <input
                      id="shipping-company"
                      type="text"
                      autoComplete="shipping organization"
                      value={shippingAddress.companyName || ''}
                      onChange={(e) => updateShipping('companyName', e.target.value)}
                      placeholder="e.g. Precision Drivetrain Service Center"
                      className={FIELD_CLASS}
                    />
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
                      className={`${FIELD_CLASS} ${
                        fieldErrors['shipping.addressLine1']
                          ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                          : ''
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
                      className={FIELD_CLASS}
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
                        className={`${FIELD_CLASS} ${
                          fieldErrors['shipping.city']
                            ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                            : ''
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
                          className={`${FIELD_CLASS} ${
                            fieldErrors['shipping.state']
                              ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                              : ''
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
                          className={`${FIELD_CLASS} ${
                            fieldErrors['shipping.state']
                              ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                              : ''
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
                        Pincode / ZIP Code <span className="text-[#8a6b00]">*</span>
                      </label>
                      <input
                        id="shipping-postal"
                        type="text"
                        required
                        autoComplete="shipping postal-code"
                        value={shippingAddress.postalCode}
                        onChange={(e) => updateShipping('postalCode', e.target.value)}
                        placeholder="48202"
                        className={`${FIELD_CLASS} ${
                          fieldErrors['shipping.postalCode']
                            ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                            : ''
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
                        className={`${FIELD_CLASS} ${
                          fieldErrors['shipping.country']
                            ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                            : ''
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

                </div>
              </SectionCard>
              <AnimatePresence initial={false}>
                {shippingComplete && showBillingContinue && (
                  <motion.div
                    initial={reduceMotion ? false : { opacity: 0, y: -18 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0, y: -12, scale: 0.96 }}
                    transition={{ duration: 0.48, ease: AUTOMOBILIC_EASE }}
                    className="pointer-events-none absolute left-0 right-0 top-full z-30 flex -translate-y-1/2 justify-center"
                  >
                    <motion.button
                      type="button"
                      whileHover={reduceMotion ? undefined : { y: 1 }}
                      whileTap={reduceMotion ? undefined : { scale: 0.98 }}
                      onClick={() => {
                        setShowBillingContinue(false);
                        document.getElementById('billing-address-heading')?.scrollIntoView({
                          behavior: reduceMotion ? 'auto' : 'smooth',
                          block: 'start',
                        });
                      }}
                      className="pointer-events-auto relative isolate inline-flex h-8 items-center gap-1.5 overflow-visible rounded-lg bg-yellow-100 px-3.5 text-[10px] font-extrabold text-neutral-950 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-[#facc15] hover:shadow-md before:pointer-events-none before:absolute before:-inset-1 before:rounded-lg before:border-2 before:border-[#facc15]/70 before:animate-[assistant-pulse_2.6s_ease-out_infinite]"
                    >
                      Billing
                      <span aria-hidden="true">&#8595;</span>
                    </motion.button>
                  </motion.div>
                )}
              </AnimatePresence>
              </div>

              {/* Section 3: Billing Address (Separate Section) */}
              <SectionCard
                headingId="billing-address-heading"
                title="Billing Info"
                isComplete={billingComplete}
                isLocked={!contactComplete}
                delay={0.14}
                minimalHeader
                headerAction={
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-[10px] font-bold text-neutral-700 transition hover:border-[#eab308] hover:bg-yellow-50/70 sm:text-[11px]">
                    <input
                      id="billing-same-as-shipping"
                      type="checkbox"
                      checked={billingSameAsShipping}
                      onChange={(event) => handleToggleSameBilling(event.target.checked)}
                      className="h-4 w-4 rounded border-neutral-300 accent-[#eab308]"
                    />
                    <span>Same as shipping address</span>
                  </label>
                }
              >
                <AnimatePresence mode="wait" initial={false}>
                  {billingSameAsShipping ? (
                    <motion.div
                      key="billing-synced"
                      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
                      transition={{ duration: 0.3, ease: AUTOMOBILIC_EASE }}
                      className="mt-5 grid gap-5 border-t border-neutral-100 pt-4 text-xs sm:grid-cols-2"
                    >
                      <div>
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-400">
                          Billing address
                        </p>
                        <p className="mt-1.5 font-bold text-neutral-900">
                          {shippingAddress.firstName || customer.firstName}{' '}
                          {shippingAddress.lastName || customer.lastName}
                        </p>
                        {shippingAddress.companyName && (
                          <p className="mt-0.5 text-neutral-600">{shippingAddress.companyName}</p>
                        )}
                        <p className="mt-1 text-neutral-600">
                          {shippingAddress.addressLine1}
                          {shippingAddress.addressLine2 ? `, ${shippingAddress.addressLine2}` : ''}
                        </p>
                        <p className="mt-0.5 text-neutral-600">
                          {[shippingAddress.city, shippingAddress.state, shippingAddress.postalCode]
                            .filter(Boolean)
                            .join(', ')}
                        </p>
                        <p className="mt-0.5 text-neutral-600">{shippingAddress.country}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-400">
                          Contact details
                        </p>
                        <p className="mt-1.5 break-all font-medium text-neutral-800">
                          {shippingAddress.email || customer.email}
                        </p>
                        <p className="mt-0.5 text-neutral-600">
                          {shippingAddress.phone || customer.phone}
                        </p>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="billing-separate"
                      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
                      transition={{ duration: 0.25, ease: AUTOMOBILIC_EASE }}
                      className="mt-5 space-y-4"
                    >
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
                            className={`${FIELD_CLASS} ${
                              fieldErrors['billing.firstName']
                                ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                                : ''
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
                            className={`${FIELD_CLASS} ${
                              fieldErrors['billing.lastName']
                                ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                                : ''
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
                          className={FIELD_CLASS}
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
                            className={`${FIELD_CLASS} ${
                              fieldErrors['billing.email']
                                ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                                : ''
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
                            className={`${FIELD_CLASS} ${
                              fieldErrors['billing.phone']
                                ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                                : ''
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
                          className={`${FIELD_CLASS} ${
                            fieldErrors['billing.addressLine1']
                              ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                              : ''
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
                          className={FIELD_CLASS}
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
                            className={`${FIELD_CLASS} ${
                              fieldErrors['billing.city']
                                ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                                : ''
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
                              className={`${FIELD_CLASS} ${
                                fieldErrors['billing.state']
                                  ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                                  : ''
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
                              className={`${FIELD_CLASS} ${
                                fieldErrors['billing.state']
                                  ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                                  : ''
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
                            Pincode / ZIP Code <span className="text-[#8a6b00]">*</span>
                          </label>
                          <input
                            id="billing-postal"
                            type="text"
                            required
                            autoComplete="billing postal-code"
                            value={billingAddress.postalCode}
                            onChange={(e) => updateBilling('postalCode', e.target.value)}
                            placeholder="60601"
                            className={`${FIELD_CLASS} ${
                              fieldErrors['billing.postalCode']
                                ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                                : ''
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
                            className={`${FIELD_CLASS} ${
                              fieldErrors['billing.country']
                                ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                                : ''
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
                    </motion.div>
                  )}
                </AnimatePresence>
              </SectionCard>

              </>}

              {paymentOnly && <>
              {/* Section 4: Payment Method & Card Details */}
              <SectionCard
                headingId="payment-method-heading"
                stepNumber="04"
                badge="Payment & Security"
                title="Payment Method & Card Details"
                subtitle="Select your preferred payment option. All card transactions are protected with 256-bit TLS encryption."
                icon={<IconCreditCard className="h-5 w-5" />}
                isComplete={paymentComplete}
                delay={0.18}
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {PAYMENT_METHODS.map((method) => {
                    const active = paymentMethod === method.id;
                    return (
                      <motion.button
                        whileHover={reduceMotion ? undefined : { y: -2 }}
                        whileTap={reduceMotion ? undefined : { scale: 0.99 }}
                        key={method.id}
                        type="button"
                        onClick={() => {
                          setPaymentMethod(method.id);
                          setIsCvvFocused(false);
                          setFieldErrors((prev) => {
                            const next = { ...prev };
                            Object.keys(next).forEach((k) => {
                              if (k.startsWith('card.')) delete next[k];
                            });
                            return next;
                          });
                        }}
                        className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all ${
                          active
                            ? 'border-[#eab308] bg-yellow-50/75 shadow-sm ring-2 ring-[#facc15]/30'
                            : 'border-neutral-200 bg-neutral-50/60 hover:border-neutral-300 hover:bg-white'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                                active
                                  ? 'bg-[#facc15] text-neutral-950'
                                  : 'bg-neutral-200 text-neutral-700'
                              }`}
                            >
                              {method.badge}
                            </span>
                            {active && (
                              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-neutral-950 text-[#facc15]">
                                <IconCheck className="h-2.5 w-2.5" />
                              </span>
                            )}
                          </div>
                          <p className="mt-2.5 text-xs font-extrabold text-neutral-950">
                            {method.title}
                          </p>
                        </div>
                        <p className="mt-1.5 text-[11px] leading-snug text-neutral-500">
                          {method.subtitle}
                        </p>
                      </motion.button>
                    );
                  })}
                </div>

                {/* Animated Payment Panel Switcher */}
                <AnimatePresence mode="wait" initial={false}>
                  {paymentMethod === 'paypal' && (
                    <motion.div
                      key="payment-paypal"
                      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduceMotion ? undefined : { opacity: 0, y: -10 }}
                      transition={{ duration: 0.25, ease: AUTOMOBILIC_EASE }}
                      className="mt-5"
                    >
                      <PayPalCheckoutButtons
                        disabled={isUpdatingShipping}
                        validateForm={validateCheckoutForm}
                        buildPayload={buildNormalizedPayPalPayload}
                        onOrderConfirmed={handlePayPalOrderConfirmed}
                        onError={(msg) => setErrorMsg(msg)}
                        onProcessingChange={setIsSubmitting}
                      />
                    </motion.div>
                  )}

                  {paymentMethod === 'card' && (
                    <motion.div
                      key="payment-card"
                      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduceMotion ? undefined : { opacity: 0, y: -10 }}
                      transition={{ duration: 0.25, ease: AUTOMOBILIC_EASE }}
                      className="mt-5 rounded-2xl border border-neutral-200/90 bg-neutral-50/80 p-4 sm:p-6"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200/80 pb-3.5">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-neutral-950 text-[#facc15]">
                            <IconCreditCard className="h-4 w-4" />
                          </span>
                          <div>
                            <h3 className="text-xs font-extrabold text-neutral-950 sm:text-sm">
                              Card Details
                            </h3>
                            <p className="text-[11px] text-neutral-500">
                              Enter your credit or debit card details below
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {(['Visa', 'Mastercard', 'American Express', 'Discover'] as const).map(
                            (brand) => {
                              const detected =
                                cardDigits.length > 0 && detectedBrand === brand;
                              return (
                                <span
                                  key={brand}
                                  className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold uppercase transition-all ${
                                    detected
                                      ? 'scale-105 border-[#eab308] bg-[#facc15] text-neutral-950 shadow-sm'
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

                      {/* Interactive Live Card Preview + Form Grid */}
                      <div className="mt-5 grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-center">
                        <div className="flex justify-center xl:col-span-5 xl:justify-start">
                          <LiveCardPreview
                            cardholderName={cardholderName}
                            cardNumber={cardNumber}
                            cardExpiry={cardExpiry}
                            cardCvv={cardCvv}
                            brand={detectedBrand}
                            isFlipped={isCvvFocused}
                          />
                        </div>

                        <div className="space-y-4 xl:col-span-7">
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
                              className={`${FIELD_CLASS} ${
                                fieldErrors['card.cardholderName']
                                  ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                                  : ''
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
                              {cardDigits.length >= 1 && (
                                <span className="text-[11px] font-extrabold text-[#8a6b00]">
                                  {detectedBrand}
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
                              className={`${FIELD_CLASS} font-mono tracking-wider ${
                                fieldErrors['card.cardNumber']
                                  ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                                  : ''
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
                                Expiration Date (MM/YY){' '}
                                <span className="text-[#8a6b00]">*</span>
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
                                className={`${FIELD_CLASS} font-mono ${
                                  fieldErrors['card.expiry']
                                    ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                                    : ''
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
                                onFocus={() => setIsCvvFocused(true)}
                                onBlur={() => setIsCvvFocused(false)}
                                onChange={(e) => {
                                  setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4));
                                  clearError('card.cvv');
                                }}
                                placeholder="•••"
                                className={`${FIELD_CLASS} font-mono tracking-widest ${
                                  fieldErrors['card.cvv']
                                    ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                                    : ''
                                }`}
                              />
                              {fieldErrors['card.cvv'] && (
                                <p className="mt-1 text-[11px] font-semibold text-red-600">
                                  {fieldErrors['card.cvv']}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-[11px] text-neutral-600">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-emerald-50 text-emerald-700">
                          <IconLock className="h-3.5 w-3.5" />
                        </span>
                        <span>
                          256-bit TLS protected checkout. For your security, only the card brand, expiration date, and last 4 digits are saved with your order record — full card numbers and CVV codes are never stored.
                        </span>
                      </div>
                    </motion.div>
                  )}

                  {paymentMethod === 'invoice' && (
                    <motion.div
                      key="payment-invoice"
                      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduceMotion ? undefined : { opacity: 0, y: -10 }}
                      transition={{ duration: 0.25, ease: AUTOMOBILIC_EASE }}
                      className="mt-5 rounded-2xl border border-neutral-200 bg-neutral-50/80 p-5"
                    >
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
                        className={FIELD_CLASS}
                      />
                      <p className="mt-2.5 text-[11px] leading-relaxed text-neutral-500">
                        Our commercial accounts desk will email a Net-30 invoice to your billing contact email once VIN fitment is verified.
                      </p>
                    </motion.div>
                  )}

                  {paymentMethod === 'financing' && (
                    <motion.div
                      key="payment-financing"
                      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduceMotion ? undefined : { opacity: 0, y: -10 }}
                      transition={{ duration: 0.25, ease: AUTOMOBILIC_EASE }}
                      className="mt-5 rounded-2xl border border-yellow-200 bg-yellow-50/60 p-5 text-xs text-neutral-700"
                    >
                      <p className="font-extrabold text-neutral-950">
                        Flexible Monthly Installment Plan
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed text-neutral-600">
                        After placing your order, you will receive a secure financing approval link by email with 3, 6, or 12-month options and 0% APR eligibility.
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </SectionCard>
              </>}
            </motion.div>

            {/* Right 4 Columns: Sticky Order Review & Place Order */}
            {!embedded && <motion.aside
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.1, ease: AUTOMOBILIC_EASE }}
              className="space-y-5 lg:sticky lg:top-6 lg:col-span-4"
            >
              <div className="overflow-hidden rounded-2xl border border-neutral-200/90 bg-white shadow-sm">
                <div className="border-b border-neutral-100 bg-neutral-50/70 px-5 py-4 sm:px-6">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-black tracking-tight text-neutral-900">
                      Order Review
                    </h2>
                    <Link
                      href="/cart" onClick={handleBackToCartClick}
                      className="text-xs font-extrabold text-[#8a6b00] hover:underline"
                    >
                      Edit Cart
                    </Link>
                  </div>

                  {/* Checkout Readiness Progress Bar */}
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-neutral-600">Checkout Progress</span>
                      <span
                        className={
                          completedSectionsCount === totalSectionsCount
                            ? 'text-emerald-700'
                            : 'text-[#8a6b00]'
                        }
                      >
                        {completedSectionsCount} of {totalSectionsCount} sections ready
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-neutral-200">
                      <motion.div
                        initial={false}
                        animate={{ width: `${(completedSectionsCount / 4) * 100}%` }}
                        transition={{ duration: 0.35, ease: AUTOMOBILIC_EASE }}
                        className={`h-full rounded-full ${
                          completedSectionsCount === totalSectionsCount
                            ? 'bg-emerald-500'
                            : 'bg-gradient-to-r from-[#facc15] to-[#eab308]'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                <div className="p-5 sm:p-6">
                  {/* Compact Itemized Cart Preview */}
                  <ul className="max-h-72 space-y-3 overflow-y-auto pr-1">
                    {items.map((item) => (
                      <li
                        key={item.partId}
                        className="flex gap-3 rounded-xl border border-neutral-100 bg-neutral-50/80 p-3 text-xs transition hover:border-neutral-200"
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
                          {item.vin && (
                            <p className="mt-0.5 truncate font-mono text-[10px] font-bold text-emerald-700">
                              VIN: {item.vin}
                            </p>
                          )}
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
                      <dd className="font-bold text-neutral-900"><AnimatedPrice value={summary.premiumLaborWarrantyCost} /></dd>
                    </div>
                    <div className="flex items-center justify-between text-neutral-600">
                      <dt>Liftgate Delivery</dt>
                      <dd className="font-bold text-neutral-900"><AnimatedPrice value={summary.liftgateCost} /></dd>
                    </div>
                    <div className="flex items-center justify-between text-neutral-600">
                      <dt className="inline-flex items-center gap-1">
                        <IconTruck className="h-3.5 w-3.5 text-neutral-400" />
                        <span>
                          Freight (
                          {cart?.shippingType === 'residential' ? 'Residential' : 'Commercial'})
                        </span>
                      </dt>
                      <dd className="font-bold text-neutral-900">
                        {summary.shippingCost === 0 ? (
                          <span className="text-emerald-600">FREE</span>
                        ) : (
                          <AnimatedPrice value={summary.shippingCost} />
                        )}
                      </dd>
                    </div>

                    <div className="flex items-baseline justify-between border-t border-neutral-200 pt-3.5 text-base">
                      <dt className="font-black text-neutral-900">Total Due</dt>
                      <dd className="text-2xl font-black text-[#8a6b00]">
                        <AnimatedPrice value={summary.grandTotal} />
                      </dd>
                    </div>
                  </dl>

                  <motion.button
                    whileHover={reduceMotion ? undefined : { y: -1.5 }}
                    whileTap={reduceMotion ? undefined : { scale: 0.985 }}
                    type="submit"
                    disabled={isSubmitting || isUpdatingShipping}
                    className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#facc15] px-5 text-xs font-extrabold uppercase tracking-wide text-neutral-950 shadow-sm transition-colors duration-200 hover:bg-[#eab308] hover:shadow-md disabled:opacity-60"
                  >
                    {isSubmitting ? (
                      <IconSpinner className="h-4 w-4 text-neutral-950" />
                    ) : (
                      <IconLock className="h-4 w-4 text-neutral-950" />
                    )}
                    <span>
                      {isSubmitting
                        ? 'Processing Payment...'
                        : !paymentOnly
                          ? `Continue to Payment · $${summary.grandTotal.toFixed(2)}`
                          : paymentMethod === 'paypal'
                            ? `Continue to PayPal · $${summary.grandTotal.toFixed(2)}`
                            : `Place Order · $${summary.grandTotal.toFixed(2)}`}
                    </span>
                  </motion.button>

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
              </div>

              {/* Specialist Desk */}
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#161824] via-[#1c2033] to-neutral-950 p-5 text-white shadow-sm">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-[#facc15]/15 blur-2xl"
                />
                <div className="relative z-10">
                  <span className="inline-block rounded-md bg-[#facc15] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-neutral-950">
                    Secure Freight Dispatch
                  </span>
                  <h3 className="mt-2.5 text-sm font-black">
                    Questions About Commercial or Residential Freight?
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-neutral-300">
                    Our parts specialists verify your VIN and coordinate liftgate or repair-shop delivery windows prior to dispatch.
                  </p>
                  <a
                    href="tel:+18001234567890"
                    className="mt-3.5 flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.07] px-3.5 py-2.5 text-xs transition hover:border-[#facc15]/40 hover:bg-white/10"
                  >
                    <span className="inline-flex items-center gap-2 text-neutral-300">
                      <IconPhone className="h-4 w-4 text-[#facc15]" />
                      24/7 Dispatch Desk
                    </span>
                    <span className="font-extrabold text-[#facc15]">(800) 1234 5678 90</span>
                  </a>
                </div>
              </div>
            </motion.aside>}
          </form>
        )}
      </div>
    </PageContainer>
  );
}
