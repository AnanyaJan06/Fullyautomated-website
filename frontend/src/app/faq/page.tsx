import type { Metadata } from 'next';
import Link from 'next/link';
import { FaqAccordion } from '@/components/faq/FaqAccordion';

export const metadata: Metadata = {
  title: 'Help Center & FAQs | Automobilic Auto Parts',
  description:
    'Frequently asked questions about VIN fitment verification, engine & transmission warranties, core returns, and freight shipping.',
};

interface FaqCategory {
  id: string;
  badge: string;
  title: string;
  description: string;
  items: {
    question: string;
    answer: string;
  }[];
}

const FAQ_CATEGORIES: FaqCategory[] = [
  {
    id: 'fitment-vin',
    badge: 'FITMENT & COMPATIBILITY',
    title: 'VIN & Vehicle Fitment Verification',
    description:
      'How we make sure every engine or transmission matches your exact vehicle specification.',
    items: [
      {
        question: 'How do you guarantee a part will fit my vehicle?',
        answer:
          'Every engine and transmission order is cross-checked against OEM interchange databases using your vehicle Year, Make, Model, and 17-digit VIN. If a mismatch is detected before dispatch, our ASE specialists contact you immediately to confirm the exact sub-model or engine code.',
      },
      {
        question: 'Where can I find my 17-digit VIN?',
        answer:
          'Your 17-digit Vehicle Identification Number (VIN) is located on the driver-side dashboard (visible through the lower corner of the windshield), on the driver-side door jamb sticker, or on your vehicle registration and insurance documents.',
      },
      {
        question: 'What is the difference between New, Refurbished, and Used parts?',
        answer:
          'New parts are factory-fresh OEM or certified aftermarket units with zero miles. Refurbished (remanufactured) assemblies are torn down, machined to OEM tolerances, and rebuilt with new bearings, seals, and gaskets. Used assemblies are low-mileage OEM units inspected and compression/pressure tested prior to shipping.',
      },
    ],
  },
  {
    id: 'shipping-freight',
    badge: 'LOGISTICS & DELIVERY',
    title: 'Freight Shipping & Order Tracking',
    description:
      'Everything you need to know about palletized engine and transmission delivery.',
    items: [
      {
        question: 'How long does shipping take for engines and transmissions?',
        answer:
          'Most in-stock engines and transmissions ship within 1â€“2 business days via LTL freight carrier and arrive within 3â€“7 business days depending on your location. You will receive a freight PRO tracking number as soon as your pallet leaves our warehouse.',
      },
      {
        question: 'What is the difference between Commercial and Residential delivery?',
        answer:
          'Commercial delivery ships directly to an auto repair shop or business address equipped with a loading dock or forklift. Residential delivery includes a liftgate-equipped freight truck so the driver can safely lower the pallet to ground level at your home garage.',
      },
      {
        question: 'What should I inspect when my freight shipment arrives?',
        answer:
          'Before signing the Bill of Lading (BOL), inspect the pallet and crate for any visible exterior damage and verify the part tag matches your invoice. If you notice any transit damage, note it clearly on the driverâ€™s delivery receipt and contact our support team within 24 hours.',
      },
    ],
  },
  {
    id: 'warranty-core',
    badge: 'COVERAGE & RETURNS',
    title: 'Warranty Plans & Core Returns',
    description:
      'Details on warranty protection, 30-day returns, and core exchange refunds.',
    items: [
      {
        question: 'What warranty plans are available on engines and transmissions?',
        answer:
          'All catalog assemblies include our Standard Warranty at no extra cost. During checkout in your Cart, you can also upgrade to our Extended 3-Year Protection Plan or Lifetime Pro Coverage for long-term peace of mind.',
      },
      {
        question: 'How does the core charge and core return refund work?',
        answer:
          'Some remanufactured engines and transmissions carry a refundable core deposit. Simply drain all fluids from your original unit, place it on the shipping pallet your replacement arrived on, and schedule a pickup within 30 days. Once inspected, your core deposit is refunded in full.',
      },
      {
        question: 'What is your 30-day return policy?',
        answer:
          'Uninstalled parts in their original shipping condition may be returned within 30 days of delivery. If an incorrect part was sent due to our error, we cover 100% of return freight costs and ship the correct replacement immediately.',
      },
    ],
  },
  {
    id: 'payment-orders',
    badge: 'BILLING & ACCOUNTS',
    title: 'Orders, Pricing & Mechanic Accounts',
    description:
      'Payment options, commercial repair shop accounts, and tax-exempt purchasing.',
    items: [
      {
        question: 'Which payment methods do you accept?',
        answer:
          'We accept Visa, MasterCard, American Express, PayPal, Apple Pay, ACH wire transfers for commercial orders, and flexible monthly financing through Affirm.',
      },
      {
        question: 'Do you offer discounts for repair shops and fleet managers?',
        answer:
          'Yes! When you register an account on our Sign Up page, choose "Mechanic Shop" or "Fleet" as your account type to unlock priority freight scheduling, dedicated specialist support, and volume pricing.',
      },
    ],
  },
];

export default function FaqPage() {
  return (
    <main className="min-h-[75vh] pb-16">
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-5 flex flex-wrap items-center gap-2 text-xs font-medium text-neutral-500"
        >
          <Link href="/" className="transition-colors hover:text-[#8a6b00]">
            Home
          </Link>
          <span>/</span>
          <span className="font-semibold text-neutral-900">Help Center &amp; FAQs</span>
        </nav>

        {/* Hero Header */}
        <section className="animate-fade-up rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-10">
          <div className="flex flex-col gap-5 sm:gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center rounded-md bg-[#facc15] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-neutral-950">
                Automobilic Knowledge Base
              </span>
              <h1 className="mt-3 text-2xl font-black tracking-tight text-neutral-900 min-[380px]:text-3xl sm:text-4xl">
                Frequently Asked Questions
              </h1>
              <p className="mt-2 text-sm leading-6 text-neutral-600 sm:text-base">
                Quick answers to common questions about vehicle fitment, LTL freight shipping, warranty plans, and core returns.
              </p>
            </div>
          </div>
        </section>

        {/* FAQ Category Sections */}
        <FaqAccordion categories={FAQ_CATEGORIES} />
      </div>
    </main>
  );
}
