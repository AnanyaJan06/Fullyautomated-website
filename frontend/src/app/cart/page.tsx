import type { Metadata } from 'next';
import { OrderPageClient } from '@/components/order/OrderPageClient';

export const metadata: Metadata = {
  title: 'Order Details & Shopping Cart | Automobilic Auto Parts',
  description:
    'Review your selected auto parts, verify vehicle VIN fitment, enter customer details, and proceed to secure checkout.',
};

export default function CartPage() {
  return <OrderPageClient />;
}
