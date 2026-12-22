import type { Metadata } from 'next';
import { CheckoutPageClient } from '@/components/checkout/CheckoutPageClient';

export const metadata: Metadata = {
  title: 'Payment | Automobilic Auto Parts',
  description: 'Choose a secure payment method and complete your auto parts order.',
};

export default function PaymentPage() {
  return <CheckoutPageClient paymentOnly />;
}
