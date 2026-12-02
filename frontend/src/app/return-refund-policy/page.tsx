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
    <main className="min-h-[75vh] bg-neutral-50/70 pb-16">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-xs font-medium text-neutral-500">
          <Link href="/" className="transition-colors hover:text-[#806000]">Home</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="font-semibold text-neutral-900">Return/Refund Policy</span>
        </nav>

        <header className="rounded-2xl bg-neutral-950 px-5 py-8 text-white shadow-sm sm:px-9 sm:py-10">
          <span className="inline-flex rounded-md bg-[#facc15] px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-neutral-950">
            Customer information
          </span>
          <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">Return/Refund Policy</h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-neutral-300 sm:text-base">
            Please read this policy carefully before making a purchase from Automobilic. It explains the procedures and conditions for returning items and requesting refunds.
          </p>
        </header>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {POLICY_SECTIONS.map((section, index) => (
            <section key={section.title} className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-4 flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#facc15] text-sm font-black text-neutral-950">
                  {index + 1}
                </span>
                <h2 className="text-base font-extrabold text-neutral-950">{section.title}</h2>
              </div>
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

        <aside className="mt-6 rounded-xl border border-[#ead36e] bg-[#fffbea] p-5 text-sm leading-6 text-neutral-700 sm:p-6">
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
