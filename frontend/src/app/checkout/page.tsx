import type { Metadata } from 'next';
import { CheckoutPageClient } from '@/components/checkout/CheckoutPageClient';

export const metadata: Metadata = {
  title: 'Checkout — Shipping & Billing | Automobilic Auto Parts',
  description:
    'Complete your shipping address, billing address, and contact details to finalize your Automobilic auto parts order.',
};

export default function CheckoutPage() {
  return <CheckoutPageClient />;
}
