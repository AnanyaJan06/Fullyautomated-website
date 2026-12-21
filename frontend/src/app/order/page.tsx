import type { Metadata } from 'next';
import { OrderPageClient } from '@/components/order/OrderPageClient';

export const metadata: Metadata = {
  title: 'Order Details & Customer Info | Automobilic Auto Parts',
  description:
    'Review your auto parts order, confirm VIN fitment and warranty coverage, and provide customer information before checkout.',
};

export default function OrderPage() {
  return <OrderPageClient pageTitle="Order Details" />;
}
