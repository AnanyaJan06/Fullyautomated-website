'use client';

import { motion, useReducedMotion } from 'motion/react';

const BENEFITS = [
  { id: 'shipping', title: 'Fast, reliable shipping', description: 'Flat shipping charge: $80.00' },
  { id: 'fitment', title: 'Fitment confidence', description: 'Parts selected for your vehicle' },
  { id: 'returns', title: 'Easy 30-day returns', description: 'Simple returns on eligible orders' },
  { id: 'support', title: 'Parts support', description: 'Get help finding the right part' },
] as const;

export function ProductBenefits() {
  const reduceMotion = useReducedMotion();

  return (
    <ul className="mt-5 space-y-4 border-t border-neutral-100 pt-5">
      {BENEFITS.map((benefit, index) => (
        <motion.li
          key={benefit.id}
          initial={reduceMotion ? false : { opacity: 0, y: -72, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{
            type: 'spring',
            stiffness: 300,
            damping: 19,
            delay: reduceMotion ? 0 : index * 0.16,
          }}
          className="flex items-center gap-3 [perspective:700px]"
        >
          <span
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-yellow-50 text-neutral-950 ring-1 ring-inset ring-yellow-200"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
              {benefit.id === 'shipping' && <><path d="M3 7h11v10H3z" /><path d="M14 10h4l3 3v4h-7z" /><circle cx="7.5" cy="18" r="1.5" /><circle cx="17.5" cy="18" r="1.5" /></>}
              {benefit.id === 'fitment' && <><path d="m5 12 4 4L19 6" /><circle cx="12" cy="12" r="9" /></>}
              {benefit.id === 'returns' && <><path d="M3 11a9 9 0 1 1 2.2 6" /><path d="M3 5v6h6" /><path d="M12 7v5l3 2" /></>}
              {benefit.id === 'support' && <><path d="M4 13v-2a8 8 0 0 1 16 0v2" /><path d="M4 13h3v6H6a2 2 0 0 1-2-2zM20 13h-3v6h1a2 2 0 0 0 2-2z" /><path d="M17 19a5 5 0 0 1-5 2" /></>}
            </svg>
          </span>
          <motion.span
            role="group"
            aria-label={`${benefit.title}. ${benefit.description}`}
            whileHover={reduceMotion ? undefined : { rotateX: 180 }}
            transition={{
              type: 'spring',
              stiffness: 140,
              damping: 16,
            }}
            className="relative min-h-12 min-w-0 flex-1 [transform-style:preserve-3d]"
          >
            <span
              aria-hidden="true"
              className="absolute inset-0 flex items-center rounded-lg px-2 text-sm font-bold leading-5 text-neutral-900 [backface-visibility:hidden]"
            >
              {benefit.title}
            </span>
            <span
              aria-hidden="true"
              className="absolute inset-0 flex items-center rounded-lg bg-[#facc15] px-2 py-1.5 text-xs font-semibold leading-4 text-neutral-950 shadow-sm [backface-visibility:hidden] [transform:rotateX(180deg)]"
            >
              {benefit.description}
            </span>
          </motion.span>
        </motion.li>
      ))}
    </ul>
  );
}
