import React from 'react';
import Link from 'next/link';

export function Footer() {
  return (
    <footer className="bg-[#161824] text-neutral-300 mt-16">
      {/* Newsletter Banner */}
      <div className="bg-[#facc15] text-neutral-950 py-7 sm:py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-5 md:gap-6">
          <div className="min-w-0">
            <h3 className="text-lg sm:text-xl md:text-2xl font-bold leading-snug">
              Join Our Automotive Newsletter &amp; Get $20 Off Your First Order
            </h3>
            <p className="text-neutral-800 text-xs sm:text-sm mt-1">
              Receive exclusive coupons, OEM fitment guides, and flash sale alerts directly in your inbox.
            </p>
          </div>

          <div className="w-full md:w-auto flex flex-col sm:flex-row gap-2 md:min-w-[340px] lg:min-w-[400px] shrink-0">
            <input
              type="email"
              placeholder="Enter your email address..."
              className="px-4 py-3 rounded-lg text-sm text-neutral-900 bg-white focus:outline-none focus:ring-2 focus:ring-neutral-950/20 flex-1 min-w-0"
            />
            <button
              type="button"
              className="bg-neutral-950 hover:bg-neutral-800 text-white font-semibold text-sm px-6 py-3 rounded-lg transition shrink-0"
            >
              Subscribe
            </button>
          </div>
        </div>
      </div>

      {/* Main 4-Column Footer */}
      <div className="max-w-7xl mx-auto py-10 sm:py-12 px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 border-b border-neutral-800">
        {/* Col 1: Brand Info */}
        <div className="min-w-0">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#facc15] text-xl font-black text-neutral-950 shadow-sm shadow-black/20">
              A
            </div>
            <div>
              <span className="block text-xl font-black leading-none tracking-tight text-white sm:text-2xl">
                AUTOMOBILIC<span className="text-[#facc15]">.</span>
              </span>
              <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-500">Parts &amp; performance</span>
            </div>
          </div>
          <p className="mb-5 max-w-sm text-sm leading-6 text-neutral-400">
            Automobilic Auto Parts &amp; Performance Tools Store. Verified OEM &amp; aftermarket components with guaranteed vehicle fitment.
          </p>
          <address className="space-y-2 text-sm leading-5 text-neutral-300 not-italic">
            <p>1550 Industrial Parkway, Suite 210,<br />Detroit, MI 48202</p>
            <a href="tel:+15558675309" className="block font-bold text-white transition-colors hover:text-[#facc15]">(555) 867-5309</a>
            <a href="mailto:support@automobilic-autoparts.com" className="block break-all text-neutral-400 transition-colors hover:text-white">support@automobilic-autoparts.com</a>
          </address>
        </div>
        {/* Col 2: Customer Service */}
        <div>
          <h4 className="text-white font-bold text-base mb-4">Customer Service</h4>
          <ul className="space-y-2.5 text-sm text-neutral-400">
            <li>
              <Link href="/return-refund-policy" className="hover:text-white transition">
                Return/Refund Policy
              </Link>
            </li>
            <li>
              <Link href="/shipping-delivery-policy" className="hover:text-white transition">
                Shipping &amp; Delivery Policy
              </Link>
            </li>
            <li>
              <Link href="/privacy-policy" className="hover:text-white transition">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/terms-and-conditions" className="hover:text-white transition">
                Terms and Conditions
              </Link>
            </li>
            <li>
              <Link href="/faq" className="hover:text-white transition">
                Help Center &amp; FAQs
              </Link>
            </li>
          </ul>
        </div>

        {/* Col 3: Popular Categories */}
        <div>
          <h4 className="text-white font-bold text-base mb-4">Top Auto Departments</h4>
          <ul className="space-y-2.5 text-sm text-neutral-400">
            <li>
              <Link href="/parts/engines" className="hover:text-white transition">
                Complete Engine Assemblies &amp; Blocks
              </Link>
            </li>
            <li>
              <Link href="/parts/transmissions" className="hover:text-white transition">
                Automatic &amp; Manual Transmissions
              </Link>
            </li>
            <li>
              <Link href="/parts" className="hover:text-white transition">
                Full Auto Parts Catalog
              </Link>
            </li>
            <li>
              <Link href="/deals" className="hover:text-white transition">
                Weekly Deals &amp; Offers
              </Link>
            </li>
            <li>
              <Link href="/cart" className="hover:text-white transition">
                Shopping Cart &amp; Order Summary
              </Link>
            </li>
            <li>
              <Link href="/checkout" className="hover:text-white transition">
                Secure Checkout
              </Link>
            </li>
          </ul>
        </div>

        {/* Col 4: Garage Hotline & App */}
        <div>
          <h4 className="text-white font-bold text-base mb-4">Specialist Support</h4>
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 mb-4">
            <span className="text-xs text-neutral-400 block">Speak with an ASE Mechanic</span>
            <span className="text-lg font-extrabold text-[#facc15] block mt-0.5">
              (+800) 1234 5678 90
            </span>
            <span className="text-xs text-neutral-500 mt-1 block">
              Mon &ndash; Sat: 8:00 AM &ndash; 8:00 PM EST
            </span>
          </div>
          <p className="text-xs text-neutral-400">
            100% Secure Checkout &mdash; Visa, MasterCard, PayPal, Apple Pay &amp; Affirm Financing.
          </p>
        </div>
      </div>

      {/* Bottom Copyright */}
      <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between text-center sm:text-left text-xs text-neutral-500 gap-3 sm:gap-4">
        <p>&copy; {new Date().getFullYear()} Automobilic Auto Parts Store. All rights reserved.</p>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <Link href="/privacy-policy" className="transition-colors hover:text-white">Privacy Policy</Link>
          <Link href="/terms-and-conditions" className="transition-colors hover:text-white">Terms &amp; Conditions</Link>
          <span>Sitemap</span>
        </div>
      </div>
    </footer>
  );
}
