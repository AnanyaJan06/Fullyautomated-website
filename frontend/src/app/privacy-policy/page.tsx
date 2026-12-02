import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Privacy Policy | Automobilic Auto Parts',
  description:
    'Learn how Automobilic collects, uses, shares, and protects personal information when you use our website.',
};

type PolicySection = {
  title: string;
  groups?: { title: string; items: string[] }[];
  paragraphs?: string[];
};

const POLICY_SECTIONS: PolicySection[] = [
  {
    title: 'Information We Collect',
    groups: [
      {
        title: 'Personal information',
        items: [
          'When you register an account, place an order, or interact with our Site, we may collect your name, email address, phone number, shipping address, and other contact details.',
          'We may also collect demographic information and preferences to personalize your experience on our Site.',
        ],
      },
      {
        title: 'Payment information',
        items: [
          'When you make a purchase, we collect payment information such as credit card details, billing address, and other relevant details needed to process your transaction securely.',
          'We do not store or retain your payment information after the transaction is completed.',
        ],
      },
      {
        title: 'Automatically collected information',
        items: [
          'We automatically collect certain information about your device and use of the Site, including IP address, browser type, operating system, referring URLs, clickstream data, and other technical information.',
          'We may use cookies, web beacons, and similar tracking technologies to collect information for analytics, personalization, and advertising.',
        ],
      },
    ],
  },
  {
    title: 'How We Use Your Information',
    groups: [
      {
        title: 'Transactional purposes',
        items: [
          'To process and fulfill orders, provide customer support, and communicate with you about transactions.',
          'To send order confirmations, shipping notifications, and account-related updates.',
        ],
      },
      {
        title: 'Communications',
        items: [
          'To send promotional and marketing communications based on your preferences or as otherwise permitted by law.',
          'You may opt out of marketing communications at any time using the unsubscribe instructions in a communication or by contacting us.',
        ],
      },
      {
        title: 'Improvement of services',
        items: [
          'To analyze and improve the functionality, performance, and user experience of our Site, products, and services.',
          'To personalize your experience and provide content, products, and recommendations tailored to your interests and preferences.',
        ],
      },
      {
        title: 'Security and fraud prevention',
        items: [
          'To protect the security of our Site and users, and to detect and prevent fraud, unauthorized access, and other illegal activity.',
          'To comply with applicable laws, regulations, legal processes, or government requests, and enforce our policies and terms of service.',
        ],
      },
    ],
  },
  {
    title: 'Information Sharing',
    groups: [
      {
        title: 'Service providers',
        items: [
          'We may disclose information to third-party service providers that help operate our Site, process payments, fulfill orders, and perform other business functions on our behalf.',
          'These providers are contractually obligated to protect your information and use it only for the purposes for which it is disclosed.',
        ],
      },
      {
        title: 'Legal compliance',
        items: [
          'We may disclose information to comply with applicable laws, regulations, legal processes, or government requests.',
          'We may also disclose information to protect our rights, property, or safety, and that of our users or others.',
        ],
      },
    ],
  },
  {
    title: 'Data Security',
    paragraphs: [
      'We take reasonable measures to protect your information and prevent unauthorized access, disclosure, alteration, or destruction. We use industry-standard security technologies and procedures to safeguard your information.',
    ],
  },
  {
    title: 'Your Choices',
    groups: [
      {
        title: 'Access and update',
        items: [
          'You may access, update, or correct your account information by signing in to your account settings or contacting us directly.',
        ],
      },
      {
        title: 'Marketing communications',
        items: [
          'You may opt out of promotional and marketing communications using the unsubscribe instructions in a communication or by contacting us.',
        ],
      },
      {
        title: 'Cookies and tracking technologies',
        items: [
          'You can control cookies and tracking technologies through your browser settings or third-party opt-out tools.',
          'Disabling cookies may affect your experience on the Site.',
        ],
      },
    ],
  },
  {
    title: 'Updates to This Privacy Policy',
    paragraphs: [
      'We may update this Privacy Policy from time to time to reflect changes in our practices or legal requirements. We will notify you of material changes by posting the updated policy on this page with a revised effective date.',
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-[75vh] bg-white pb-16">
      <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 sm:py-12 lg:px-10">
        <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-2 text-xs font-medium text-neutral-500">
          <Link href="/" className="transition-colors hover:text-[#806000]">Home</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="font-semibold text-neutral-900">Privacy Policy</span>
        </nav>

        <header className="mx-auto mb-16 max-w-3xl text-center sm:mb-20">
          <h1 className="text-3xl font-black uppercase tracking-tight text-neutral-950 sm:text-4xl lg:text-5xl">Privacy Policy</h1>
          <p className="mx-auto mt-4 max-w-3xl text-sm leading-6 text-neutral-600 sm:text-base">
            Automobilic (“we,” “us,” or “our”) is committed to protecting the privacy and security of your personal information. This Privacy Policy explains how we collect, use, disclose, and protect information obtained through our website (the “Site”). By accessing or using the Site, you consent to this Privacy Policy.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-x-16 gap-y-16 md:grid-cols-2 lg:gap-x-24 lg:gap-y-20 xl:gap-x-28 xl:gap-y-24">
          {POLICY_SECTIONS.map((section, index) => (
            <section key={section.title} className="scroll-mt-24">
              <h2 className="mb-6 border-b border-neutral-200 pb-3 text-lg font-extrabold uppercase tracking-tight text-neutral-950 sm:text-xl">
                <span className="mr-2 text-[#9b7800]">{String(index + 1).padStart(2, '0')}.</span>{section.title}
              </h2>
              {section.paragraphs?.map((paragraph) => (
                <p key={paragraph} className="text-sm leading-6 text-neutral-600">{paragraph}</p>
              ))}
              {section.groups && (
                <div className="grid gap-5 sm:grid-cols-2">
                  {section.groups.map((group) => (
                    <div key={group.title}>
                      <h3 className="mb-2 text-sm font-bold text-neutral-900">{group.title}</h3>
                      <ul className="space-y-2.5 text-sm leading-6 text-neutral-600">
                        {group.items.map((item) => (
                          <li key={item} className="flex gap-2.5">
                            <span aria-hidden="true" className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#c99d00]" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>

        <aside className="mt-16 border-t border-neutral-200 pt-6 text-center text-sm leading-6 text-neutral-600">
          <h2 className="font-bold text-neutral-950">Contact Us</h2>
          <p className="mt-1">
            If you have questions or concerns about this Privacy Policy or our privacy practices, contact us at{' '}
            <a href="mailto:support@automobilic-autoparts.com" className="font-semibold text-neutral-950 underline decoration-[#d4a900] underline-offset-2">support@automobilic-autoparts.com</a>.
          </p>
        </aside>
      </div>
    </main>
  );
}
