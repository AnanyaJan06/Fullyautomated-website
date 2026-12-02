import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Return/Refund Policy | Automobilic Auto Parts',
  description:
    'Review Automobilic return conditions, RMA process, return shipping, refund timing, warranty coverage, and restocking fees.',
};

const POLICY_SECTIONS = [
  {
    title: 'Return Conditions',
    items: [
      'Items modified or disassembled for testing are not eligible for return.',
      'Returns of items that are not the original part shipped will not be refunded.',
      'Parts are uniquely identified by markings on the part.',
    ],
  },
  {
    title: 'Return Process',
    items: [
      'To initiate a return, you must fill out an RMA (Return Merchandise Authorization) form.',
      'Report all issues in writing by mail, email, or fax so we can verify the problem with the part or installation.',
      'If you receive a damaged or incorrect part, notify our customer service department immediately. Do not send the part back before receiving an RMA.',
    ],
  },
  {
    title: 'Return Shipping',
    items: [
      'The customer is responsible for return shipping and must provide Automobilic with the return tracking number.',
      'The item must be returned within 7 business days of receiving the RMA.',
      'The return address will be provided when you contact us. Return the part to the address listed in the RMA instructions.',
      'Items sent to an incorrect Automobilic address will be forwarded to the address listed in the RMA instructions at the customer’s expense.',
    ],
  },
  {
    title: 'Refund Process',
    items: [
      'After the returned item is inspected, a refund of the original purchase price or a replacement part will be issued.',
      'Refunds are processed after the returned part has been verified and inspected.',
      'Initial shipping costs are non-refundable.',
    ],
  },
  {
    title: 'Warranty Information',
    items: [
      'The standard warranty period is 30 days from the date the part is delivered.',
      'Parts must be installed within 10 business days of delivery to be eligible for warranty coverage.',
      'Storage fees are not covered. Labor costs are covered.',
      'Repair costs for accessories sold with the part are not covered by the warranty.',
    ],
  },
  {
    title: 'Engine Assembly Warranty',
    items: [
      'Engine assemblies are guaranteed to be in good working condition. Warranty coverage is limited to the long block.',
      'Manifolds, gaskets, seals, hoses, oil pans, timing belts and covers, fuel injection, and carburetors are excluded from the warranty.',
      'High-wear parts such as the water pump, distributor cap, spark plugs, wires, and timing chain may need replacement and are not covered.',
    ],
  },
  {
    title: 'Transmission Warranty',
    items: [
      'Transmissions are guaranteed to be in good working condition, with gears shifting properly and no slipping.',
      'Transmission accessories are not covered by the warranty.',
    ],
  },
  {
    title: 'Restocking Fees',
    items: [
      'Parts refused at delivery are subject to a 30% restocking fee. The customer is responsible for shipping costs.',
      'Orders canceled after placement, or incorrect parts ordered by the customer, are subject to a 30% restocking fee.',
      'If we provide a defective part, a replacement will be issued if available, or the amount paid will be refunded after shipping costs are deducted.',
    ],
  },
];

export default function ReturnRefundPolicyPage() {
  return (
    <main className="min-h-[75vh] bg-white pb-16">
      <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 sm:py-12 lg:px-10">
        <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-2 text-xs font-medium text-neutral-500">
          <Link href="/" className="transition-colors hover:text-[#806000]">Home</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="font-semibold text-neutral-900">Return/Refund Policy</span>
        </nav>

        <header className="mx-auto mb-16 max-w-3xl text-center sm:mb-20">
          <h1 className="text-3xl font-black uppercase tracking-tight text-neutral-950 sm:text-4xl lg:text-5xl">Return/Refund Policy</h1>
          <p className="mx-auto mt-4 max-w-3xl text-sm leading-6 text-neutral-600 sm:text-base">
            Please read this policy carefully before making a purchase from Automobilic. It explains the procedures and conditions for returning items and requesting refunds.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-x-16 gap-y-16 md:grid-cols-2 lg:gap-x-24 lg:gap-y-20 xl:gap-x-28 xl:gap-y-24">
          {POLICY_SECTIONS.map((section, index) => (
            <section key={section.title} className="scroll-mt-24">
              <h2 className="mb-6 border-b border-neutral-200 pb-3 text-lg font-extrabold uppercase tracking-tight text-neutral-950 sm:text-xl">
                <span className="mr-2 text-[#9b7800]">{String(index + 1).padStart(2, '0')}.</span>{section.title}
              </h2>
              <ul className="space-y-3 text-sm leading-6 text-neutral-600">
                {section.items.map((item) => (
                  <li key={item} className="flex gap-2.5">
                    <span aria-hidden="true" className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#c99d00]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <aside className="mt-16 border-t border-neutral-200 pt-6 text-center text-sm leading-6 text-neutral-600">
          <h2 className="font-bold text-neutral-950">Need help with a return?</h2>
          <p className="mt-1">
            If you have questions about this policy, contact our customer service team at{' '}
            <a href="mailto:support@automobilic-autoparts.com" className="font-semibold text-neutral-950 underline decoration-[#d4a900] underline-offset-2">
              support@automobilic-autoparts.com
            </a>{' '}
            before sending a part back.
          </p>
        </aside>
      </div>
    </main>
  );
}
