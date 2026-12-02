import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Shipping & Delivery Policy | Automobilic Auto Parts',
  description:
    'Review Automobilic shipping, order processing, delivery, pickup, international freight, and return shipment information.',
};

type PolicySection = {
  title: string;
  paragraphs?: string[];
  bullets?: string[];
  numbered?: string[];
};

const POLICY_SECTIONS: PolicySection[] = [
  {
    title: 'Store Pickup',
    paragraphs: [
      'For certain purchases, we offer in-store and curbside pickup by appointment only. After verifying identity and the original purchase invoice, the cardholder may collect the part. Please bring the original invoice and a valid form of identification to confirm the order.',
    ],
  },
  {
    title: 'Free Shipping',
    paragraphs: [
      'We provide free standard shipping on all orders. The standard delivery timeframe for freight items is 7–10 business days. Please allow 48 working hours for order processing and part preparation before shipment. After freight pickup, the estimated arrival time may range from 5–7 days depending on the delivery location.',
    ],
    bullets: [
      'Shipping costs are non-refundable.',
      'Please ensure you select the correct part when placing an order.',
      'If you are unsure, contact us by phone or email to confirm your order.',
      'For damaged or incorrect items, refer to our Return/Refund Policy.',
      'Upon delivery, inspect all packages for missing, damaged, or incorrect parts.',
      'If a part is damaged, refuse the package and ask the shipper to return it immediately.',
    ],
  },
  {
    title: 'International Delivery',
    paragraphs: [
      'We offer international shipping. Please contact our team for further information.',
    ],
  },
  {
    title: 'Shipping Restrictions',
    paragraphs: [
      'Complimentary standard shipping is limited to the United States. For international shipping, contact us at +1 888-282-7476. To help prevent discrepancies, freight shipments to different billing and shipping addresses require government-issued identification from both the cardholder and receiver.',
    ],
  },
  {
    title: 'Delayed Orders',
    paragraphs: [
      'If your order is delayed, we will notify you promptly and provide a revised estimated delivery date.',
    ],
  },
  {
    title: 'Additional Shipping Terms',
    numbered: [
      'Expedited shipping is not available at this time.',
      'Larger parts shipped by commercial freight carrier may require a commercial address.',
      'No additional freight charges apply when the shipping address is a commercial or business address accessible by semi-truck.',
      'A forklift or similar equipment is required to unload freight deliveries.',
      'A residence with a business registered to it does not qualify as a commercial address. Residential delivery charges may apply.',
      'We work to deliver orders promptly, but delays outside our control may occasionally occur.',
      'Free standard shipping carriers vary based on part size and destination and may include UPS, USPS, FedEx, and others.',
    ],
  },
  {
    title: 'Returns',
    paragraphs: [
      'For information about return eligibility and the return process, please review our',
    ],
  },
];

export default function ShippingDeliveryPolicyPage() {
  return (
    <main className="min-h-[75vh] bg-neutral-50/70 pb-16">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-xs font-medium text-neutral-500">
          <Link href="/" className="transition-colors hover:text-[#806000]">Home</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="font-semibold text-neutral-900">Shipping &amp; Delivery Policy</span>
        </nav>

        <header className="rounded-2xl bg-neutral-950 px-5 py-8 text-white shadow-sm sm:px-9 sm:py-10">
          <span className="inline-flex rounded-md bg-[#facc15] px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-neutral-950">
            Orders &amp; delivery
          </span>
          <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">Shipping &amp; Delivery Policy</h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-neutral-300 sm:text-base">
            This Shipping &amp; Delivery Policy forms part of Automobilic’s Terms and Conditions and should be read together with them. Please review this policy carefully when purchasing our products. It applies to every order placed with us.
          </p>
        </header>

        <div className="mt-6 space-y-4">
          {POLICY_SECTIONS.map((section, index) => (
            <section key={section.title} className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-4 flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#facc15] text-sm font-black text-neutral-950">{index + 1}</span>
                <h2 className="text-lg font-extrabold text-neutral-950">{section.title}</h2>
              </div>
              {section.paragraphs?.map((paragraph) => (
                <p key={paragraph} className="text-sm leading-6 text-neutral-600">
                  {paragraph}{' '}
                  {section.title === 'Returns' && (
                    <Link href="/return-refund-policy" className="font-semibold text-neutral-950 underline decoration-[#d4a900] underline-offset-2 hover:text-[#806000]">
                      Return/Refund Policy
                    </Link>
                  )}
                  {section.title === 'Returns' && '.'}
                </p>
              ))}
              {section.bullets && (
                <ul className="mt-4 space-y-2.5 text-sm leading-6 text-neutral-600">
                  {section.bullets.map((item) => (
                    <li key={item} className="flex gap-2.5">
                      <span aria-hidden="true" className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#c99d00]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
              {section.numbered && (
                <ol className="space-y-2.5 text-sm leading-6 text-neutral-600">
                  {section.numbered.map((item, itemIndex) => (
                    <li key={item} className="flex gap-3">
                      <span className="w-5 shrink-0 font-bold text-[#806000]">{itemIndex + 1}.</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          ))}
        </div>

        <aside className="mt-6 rounded-xl border border-[#ead36e] bg-[#fffbea] p-5 text-sm leading-6 text-neutral-700 sm:p-6">
          <h2 className="font-bold text-neutral-950">Questions about shipping?</h2>
          <p className="mt-1">
            Call us at{' '}
            <a href="tel:+18882827476" className="font-semibold text-neutral-950 underline decoration-[#d4a900] underline-offset-2">+1 888-282-7476</a>{' '}
            or email{' '}
            <a href="mailto:support@automobilic-autoparts.com" className="font-semibold text-neutral-950 underline decoration-[#d4a900] underline-offset-2">support@automobilic-autoparts.com</a>.
          </p>
        </aside>
      </div>
    </main>
  );
}
