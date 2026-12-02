import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Terms and Conditions | Automobilic Auto Parts',
  description:
    'Read the terms and conditions for using the Automobilic website, including cookies, content licenses, comments, and hyperlinks.',
};

type TermsSection = {
  title: string;
  paragraphs?: string[];
  bullets?: string[];
};

const TERMS_SECTIONS: TermsSection[] = [
  {
    title: 'Acceptance of These Terms',
    paragraphs: [
      'Welcome to Automobilic. These Terms and Conditions outline the rules and regulations for using our website.',
      'By accessing this website, we assume you accept these Terms and Conditions in full. Do not continue to use our website if you do not accept all the terms and conditions stated on this page.',
      'The following terminology applies to these Terms and Conditions, our Privacy Policy, our Disclaimer Notice, and any or all agreements: “Client,” “You,” and “Your” refer to you, the person accessing this website and accepting the Company’s terms and conditions. “The Company,” “Ourselves,” “We,” “Our,” and “Us” refer to Automobilic. “Party,” “Parties,” or “Us” refers to both the Client and Automobilic, or either the Client or Automobilic. All terms refer to the offer, acceptance, and consideration of payment necessary to provide assistance to the Client in the most appropriate manner, whether through formal meetings of a fixed duration or any other means, for the purpose of meeting the Client’s needs regarding the Company’s stated services and products, in accordance with applicable law.',
    ],
  },
  {
    title: 'Cookies',
    paragraphs: [
      'We use cookies. By using our website, you consent to our use of cookies in accordance with our Privacy Policy.',
    ],
  },
  {
    title: 'License',
    paragraphs: [
      'Unless otherwise stated, Automobilic and/or its licensors own the intellectual property rights for all material on our website. All intellectual property rights are reserved. You may view and/or print pages from our website for your personal use, subject to the restrictions in these Terms and Conditions.',
      'You must not:',
    ],
    bullets: [
      'Republish material from our website.',
      'Sell, rent, or sublicense material from our website.',
      'Reproduce, duplicate, or copy material from our website.',
    ],
  },
  {
    title: 'User Comments',
    paragraphs: [
      'Certain parts of this website may allow users to post and exchange opinions, information, material, and data (“Comments”). We do not screen, edit, publish, or review Comments before they appear on the website. Comments do not reflect the views or opinions of Automobilic, its agents, or affiliates; they reflect the views and opinions of the people who post them. To the extent permitted by applicable law, Automobilic is not responsible or liable for Comments or for any loss, cost, liability, damages, or expenses caused or suffered as a result of using, posting, or displaying Comments on this website.',
      'We reserve the right to monitor Comments and remove any that we consider, in our sole discretion, inappropriate, offensive, or otherwise in breach of these Terms and Conditions.',
      'You warrant and represent that:',
    ],
    bullets: [
      'You are entitled to post the Comments on our website and have all necessary licenses and consents to do so.',
      'The Comments do not infringe any intellectual property or other proprietary right of a third party, including copyright, patent, or trademark rights.',
      'The Comments do not contain defamatory, libelous, offensive, indecent, or otherwise unlawful material, or material that invades privacy.',
    ],
  },
  {
    title: 'Rights to Comments',
    paragraphs: [
      'You grant Automobilic a non-exclusive, royalty-free license to use, reproduce, edit, and authorize others to use, reproduce, and edit your Comments in any form, format, or media.',
    ],
  },
  {
    title: 'Hyperlinking to Our Content',
    paragraphs: [
      'The following organizations may link to our website without prior written approval:',
    ],
    bullets: [
      'Government agencies.',
      'Search engines.',
      'News organizations.',
      'Online directory distributors, when they list us in a directory, may link to our website in the same manner as they link to other listed businesses.',
      'Systemwide Accredited Businesses, except soliciting nonprofit organizations, charity shopping malls, and charity fundraising groups, which may not link to our website.',
    ],
  },
  {
    title: 'Linking Requirements',
    paragraphs: [
      'These organizations may link to our home page, publications, or other website information as long as the link:',
    ],
    bullets: [
      'Is not misleading.',
      'Does not falsely imply sponsorship, endorsement, or approval of the linking party or its products or services.',
      'Fits within the context of the linking party’s website.',
    ],
  },
  {
    title: 'Link Requests',
    paragraphs: [
      'We may consider and approve, in our sole discretion, link requests from commonly known consumer or business information sources; dot-com community sites; associations or other groups representing charities; online directory distributors; internet portals; accounting, law, and consulting firms; and educational institutions and trade associations.',
      'We will approve requests from these organizations if we determine that:',
    ],
    bullets: [
      'The link would not reflect unfavorably on Automobilic or its accredited businesses. Organizations representing inherently suspect businesses, such as work-at-home opportunities, will not be allowed to link.',
      'The organization does not have an unsatisfactory record with us.',
      'The benefit to Automobilic from the visibility associated with the hyperlink outweighs the absence of a direct relationship with the organization.',
      'The link is in the context of general resource information or is otherwise consistent with editorial content in a newsletter or similar product that furthers the organization’s mission.',
    ],
  },
  {
    title: 'Approved Links and Link Requests',
    paragraphs: [
      'If you are among the organizations listed above and are interested in linking to our website, notify us by emailing support@automobilic-autoparts.com. Include your name, organization name, contact information (such as a phone number or email address), your website URL, the URLs from which you intend to link to our website, and the URLs on our website to which you would like to link. Please allow 2–3 weeks for a response.',
      'Approved organizations may link to our website using our corporate name, our website address, or another description of our website or material that makes sense within the context and format of the linking party’s content.',
      'Automobilic’s logo or other artwork may not be used for linking without a trademark license agreement.',
    ],
  },
  {
    title: 'Reservation of Rights',
    paragraphs: [
      'We reserve the right, at any time and in our sole discretion, to request that you remove all links or any particular link to our website. You agree to remove links to our website immediately upon request. We also reserve the right to amend these Terms and Conditions and our linking policy at any time. By continuing to link to our website, you agree to be bound by and abide by these linking terms and conditions.',
    ],
  },
  {
    title: 'Removal of Links from Our Website',
    paragraphs: [
      'If you find any link on our website or any linked website objectionable for any reason, you may contact us. We will consider requests to remove links, but we have no obligation to do so or to respond directly to you.',
    ],
  },
];

export default function TermsAndConditionsPage() {
  return (
    <main className="min-h-[75vh] bg-neutral-50/70 pb-16">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-xs font-medium text-neutral-500">
          <Link href="/" className="transition-colors hover:text-[#806000]">Home</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="font-semibold text-neutral-900">Terms and Conditions</span>
        </nav>

        <header className="rounded-2xl bg-neutral-950 px-5 py-8 text-white shadow-sm sm:px-9 sm:py-10">
          <span className="inline-flex rounded-md bg-[#facc15] px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-neutral-950">
            Website information
          </span>
          <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">Terms and Conditions</h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-neutral-300 sm:text-base">
            These terms explain the rules for using the Automobilic website. Please read them before continuing to use the site.
          </p>
        </header>

        <div className="mt-6 space-y-4">
          {TERMS_SECTIONS.map((section, index) => (
            <section key={section.title} className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-4 flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#facc15] text-sm font-black text-neutral-950">{index + 1}</span>
                <h2 className="text-lg font-extrabold text-neutral-950">{section.title}</h2>
              </div>
              <div className="space-y-3 text-sm leading-6 text-neutral-600">
                {section.paragraphs?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              </div>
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
            </section>
          ))}
        </div>

        <aside className="mt-6 rounded-xl border border-[#ead36e] bg-[#fffbea] p-5 text-sm leading-6 text-neutral-700 sm:p-6">
          <h2 className="font-bold text-neutral-950">Questions about these terms?</h2>
          <p className="mt-1">
            Contact us at{' '}
            <a href="mailto:support@automobilic-autoparts.com" className="font-semibold text-neutral-950 underline decoration-[#d4a900] underline-offset-2">support@automobilic-autoparts.com</a>.
          </p>
        </aside>
      </div>
    </main>
  );
}
