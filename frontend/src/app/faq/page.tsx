import type { Metadata } from 'next';
import Link from 'next/link';
import { FaqAccordion } from '@/components/faq/FaqAccordion';

export const metadata: Metadata = {
  title: 'Frequently Asked Questions | Automobilic Auto Parts',
  description:
    'Answers about ordering auto parts, vehicle fitment, shipping, delivery, returns, and warranties from Automobilic.',
};

interface FaqCategory {
  id: string;
  title: string;
  items: { question: string; answer: string }[];
}

const FAQ_CATEGORIES: FaqCategory[] = [
  {
    id: 'orders',
    title: 'Order & Payment',
    items: [
      {
        question: 'How long does it take to process my order?',
        answer:
          'Please allow up to 48 working hours for order processing and part preparation before shipment. Delivery estimates depend on the item, carrier, and destination.',
      },
      {
        question: 'Can I cancel or change an order?',
        answer:
          'Contact our team as soon as possible if you need to change or cancel an order. Cancellations after placement may be subject to the restocking terms in our Return/Refund Policy. Once an order has shipped, cancellation may no longer be possible.',
      },
      {
        question: 'Which payment methods do you accept?',
        answer:
          'Available payment options are shown during checkout. They may include Visa, MasterCard, PayPal, Apple Pay, and Affirm.',
      },
    ],
  },
  {
    id: 'shipping-freight',
    title: 'Shipping & Delivery',
    items: [
      {
        question: 'When should I expect my order?',
        answer:
          'Freight orders generally take 7–10 business days. After carrier pickup, the estimated arrival time is usually 5–7 days, depending on the delivery location. We will share updates if an order is delayed.',
      },
      {
        question: 'Is standard shipping free?',
        answer:
          'Shipping options and any applicable charges are shown in your cart before checkout. Our Shipping & Delivery Policy explains US standard shipping, freight delivery, and international shipping arrangements.',
      },
      {
        question: 'Do freight deliveries need a commercial address?',
        answer:
          'Large freight shipments may require a commercial address accessible to a semi-truck and equipment such as a forklift for unloading. Residential delivery charges may apply to home addresses.',
      },
      {
        question: 'What should I do if my delivery is damaged?',
        answer:
          'Inspect the packages when they arrive. If a part is damaged, refuse the package and ask the carrier to return it, then contact our support team promptly.',
      },
    ],
  },
  {
    id: 'fitment-vin',
    title: 'Parts & Fitment',
    items: [
      {
        question: 'How can I check whether a part fits my vehicle?',
        answer:
          'Use the vehicle filters and fitment details on the product page to check the listed year, make, and model. Engine and transmission configurations can vary, so contact our team with your VIN if you need help confirming a match.',
      },
      {
        question: 'Where can I find my VIN?',
        answer:
          'Your 17-character VIN is commonly printed on the driver-side dashboard near the windshield, on the driver-side door-jamb label, and on vehicle registration or insurance documents.',
      },
      {
        question: 'Are accessories included with an engine or transmission?',
        answer:
          'Included components can vary by listing. Review the product description and warranty terms carefully; some accessories and high-wear components are excluded from warranty coverage.',
      },
    ],
  },
  {
    id: 'returns-warranty',
    title: 'Returns, Warranty & Refunds',
    items: [
      {
        question: 'How do I start a return?',
        answer:
          'Contact customer service and obtain a Return Merchandise Authorization (RMA) before sending anything back. Returned items must be the original part shipped and must not have been modified or disassembled for testing.',
      },
      {
        question: 'When will I receive my refund?',
        answer:
          'Refunds or replacements are issued after the returned part is received and inspected. Original shipping costs are non-refundable. See our Return/Refund Policy for the complete process and conditions.',
      },
      {
        question: 'How long is the standard warranty?',
        answer:
          'The standard warranty period is 30 days from delivery. The part must be installed within 10 business days of delivery to qualify. Coverage exclusions vary by part type; review the Return/Refund Policy for details.',
      },
    ],
  },
];

export default function FaqPage() {
  return (
    <main className="min-h-[75vh] bg-white pb-16">
      <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 sm:py-12 lg:px-10">
        <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-2 text-xs font-medium text-neutral-500">
          <Link href="/" className="transition-colors hover:text-[#806000]">Home</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="font-semibold text-neutral-900">FAQ</span>
        </nav>

        <header className="mx-auto mb-16 max-w-3xl text-center sm:mb-20">
          <h1 className="text-3xl font-black uppercase tracking-tight text-neutral-950 sm:text-4xl lg:text-5xl">
            Frequently Asked Questions
          </h1>
        </header>

        <FaqAccordion categories={FAQ_CATEGORIES} />
      </div>
    </main>
  );
}
