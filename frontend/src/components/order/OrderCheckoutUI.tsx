'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { CardBrand } from '@/types';

export const AUTOMOBILIC_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const FIELD_CLASS =
  'mt-1.5 h-11 w-full rounded-xl border border-neutral-200/90 bg-white px-3.5 text-xs text-neutral-900 shadow-[0_1px_2px_rgba(0,0,0,0.02)] outline-none transition-all duration-200 placeholder:text-neutral-400 hover:border-neutral-300 focus:border-[#a88100] focus:ring-4 focus:ring-[#facc15]/20 sm:text-sm';

export const TEXTAREA_CLASS =
  'mt-1.5 w-full rounded-xl border border-neutral-200/90 bg-white p-3.5 text-xs text-neutral-900 shadow-[0_1px_2px_rgba(0,0,0,0.02)] outline-none transition-all duration-200 placeholder:text-neutral-400 hover:border-neutral-300 focus:border-[#a88100] focus:ring-4 focus:ring-[#facc15]/20 sm:text-sm';

export function IconCheck({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className={className}>
      <path
        d="M4.5 10.2 8.2 14l7.3-7.8"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconShield({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6l-7-3Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="m9.2 12.2 2 2 3.8-4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconTruck({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M3 7h11v10H3zM14 10h4l3 3v4h-7v-7Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="7.5" cy="18" r="1.6" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="17.5" cy="18" r="1.6" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export function IconLock({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className={className}>
      <rect
        x="5"
        y="11"
        width="14"
        height="9"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M8 11V8a4 4 0 1 1 8 0v3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function IconCreditCard({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className={className}>
      <rect
        x="2.5"
        y="5"
        width="19"
        height="14"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path d="M2.5 10h19" stroke="currentColor" strokeWidth="1.8" />
      <path d="M6.5 15h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconUser({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className={className}>
      <circle cx="12" cy="8.2" r="3.6" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M5 19.2c1.2-3.2 4-4.7 7-4.7s5.8 1.5 7 4.7"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function IconMapPin({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M12 21s6.5-5.2 6.5-10.5a6.5 6.5 0 1 0-13 0C5.5 15.8 12 21 12 21Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="10.5" r="2.2" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export function IconReceipt({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M9 8h6M9 12h6M9 16h3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconPhone({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M6.6 3.5h3l1.3 4-1.8 1.4a13.5 13.5 0 0 0 6 6l1.4-1.8 4 1.3v3a2 2 0 0 1-2.2 2A15.8 15.8 0 0 1 4.6 5.7 2 2 0 0 1 6.6 3.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconSearch({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className={className}>
      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="m16 16 4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconTrash({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconPrinter({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M7 8V4h10v4M6 17H4.5A1.5 1.5 0 0 1 3 15.5v-5A1.5 1.5 0 0 1 4.5 9h15a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 1-1.5 1.5H18"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="7" y="14" width="10" height="6" rx="1" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export function IconSpinner({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={`animate-spin ${className}`}
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeWidth="2.5"
        className="opacity-25"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface OrderHeroBannerProps {
  badge: string;
  title: string;
  subtitle: string;
  currentStep: 2 | 3 | 4; // 4 = confirmed
  breadcrumbs: { label: string; href?: string }[];
  showGuarantees?: boolean;
}

export function OrderHeroBanner({
  badge,
  title,
  subtitle,
  currentStep,
  breadcrumbs,
  showGuarantees = false,
}: OrderHeroBannerProps) {
  const reduceMotion = useReducedMotion();

  const steps = [
    {
      num: 1,
      title: 'Parts Selected',
      href: '/parts',
      status: 'complete' as const,
    },
    {
      num: 2,
      title: 'Order & Customer Info',
      href: '/cart',
      status:
        currentStep > 2
          ? ('complete' as const)
          : currentStep === 2
            ? ('active' as const)
            : ('upcoming' as const),
    },
    {
      num: 3,
      title: 'Checkout & Dispatch',
      href: undefined,
      status:
        currentStep > 3
          ? ('complete' as const)
          : currentStep === 3
            ? ('active' as const)
            : ('upcoming' as const),
    },
  ];

  const progressWidth = currentStep >= 4 ? '100%' : currentStep === 3 ? '100%' : '50%';

  return (
    <div className="relative overflow-hidden bg-gradient-to-br from-[#161824] via-[#1b1f30] to-neutral-950 text-white shadow-md">
      {/* Subtle geometric dot grid matching AuthExperience */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.09]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.45) 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }}
      />
      {/* Ambient subtle gold glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#facc15]/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-[#facc15]/5 blur-3xl"
      />

      <div className="relative z-10 mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <nav
          aria-label="Breadcrumb"
          className="mb-3.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-400"
        >
          {breadcrumbs.map((crumb, index) => (
            <span key={crumb.label} className="inline-flex items-center gap-2">
              {index > 0 && <span className="text-neutral-600">/</span>}
              {crumb.href ? (
                <Link href={crumb.href} className="transition-colors hover:text-[#facc15]">
                  {crumb.label}
                </Link>
              ) : (
                <span className="font-bold text-white" aria-current="page">
                  {crumb.label}
                </span>
              )}
            </span>
          ))}
        </nav>

        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: AUTOMOBILIC_EASE }}
            className="max-w-2xl"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-[#facc15]/30 bg-[#facc15]/15 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#facc15] sm:text-[11px]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#facc15]" />
              {badge}
            </span>
            <h1 className="mt-3 text-2xl font-black tracking-tight text-white sm:text-3xl lg:text-4xl">
              {title}
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-neutral-300 sm:text-sm">
              {subtitle}
            </p>
          </motion.div>

          {/* Animated 3-Step Stepper */}
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08, ease: AUTOMOBILIC_EASE }}
            className="relative rounded-2xl border border-white/10 bg-white/[0.05] p-3.5 backdrop-blur-md sm:min-w-[440px] sm:p-4"
          >
            {/* Progress Track Line */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-10 right-10 top-[29px] hidden h-0.5 bg-white/10 sm:block"
            >
              <motion.div
                initial={reduceMotion ? false : { width: '0%' }}
                animate={{ width: progressWidth }}
                transition={{ duration: 0.65, ease: AUTOMOBILIC_EASE }}
                className="h-full bg-gradient-to-r from-emerald-400 via-[#facc15] to-[#facc15]"
              />
            </div>

            <ol className="relative z-10 grid grid-cols-3 gap-2 sm:gap-4">
              {steps.map((step) => {
                const isDone = step.status === 'complete';
                const isActive = step.status === 'active';
                const content = (
                  <div className="flex flex-col items-center gap-1.5 text-center sm:items-start sm:text-left">
                    <div className="relative flex items-center justify-center">
                      {isActive && !reduceMotion && (
                        <motion.span
                          aria-hidden="true"
                          initial={{ scale: 0.9, opacity: 0.6 }}
                          animate={{ scale: [1, 1.38, 1], opacity: [0.55, 0, 0.55] }}
                          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                          className="absolute inset-0 rounded-full bg-[#facc15]/40"
                        />
                      )}
                      <motion.span
                        initial={reduceMotion ? false : { scale: 0.85 }}
                        animate={{ scale: 1 }}
                        transition={{ duration: 0.35, ease: AUTOMOBILIC_EASE }}
                        className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-black shadow-sm transition-colors ${
                          isDone
                            ? 'bg-emerald-500 text-neutral-950'
                            : isActive
                              ? 'bg-[#facc15] text-neutral-950 ring-4 ring-[#facc15]/20'
                              : 'border border-neutral-600 bg-neutral-900/90 text-neutral-400'
                        }`}
                      >
                        {isDone ? <IconCheck className="h-3.5 w-3.5" /> : step.num}
                      </motion.span>
                    </div>
                    <div className="min-w-0">
                      <span
                        className={`block text-[10px] font-extrabold uppercase tracking-wider ${
                          isDone
                            ? 'text-emerald-400'
                            : isActive
                              ? 'text-[#facc15]'
                              : 'text-neutral-400'
                        }`}
                      >
                        Step {step.num}
                      </span>
                      <span
                        className={`block text-[11px] font-bold leading-tight sm:text-xs ${
                          isDone || isActive ? 'text-white' : 'text-neutral-400'
                        }`}
                      >
                        {step.title}
                      </span>
                    </div>
                  </div>
                );

                return (
                  <li key={step.num}>
                    {step.href && isDone ? (
                      <Link
                        href={step.href}
                        className="block rounded-lg transition hover:opacity-90"
                      >
                        {content}
                      </Link>
                    ) : (
                      content
                    )}
                  </li>
                );
              })}
            </ol>
          </motion.div>
        </div>

        {showGuarantees && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.14, ease: AUTOMOBILIC_EASE }}
            className="mt-6 grid grid-cols-1 gap-3 border-t border-white/10 pt-4 text-xs sm:grid-cols-3"
          >
            <div className="flex items-center gap-2.5 text-neutral-200">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 ring-1 ring-inset ring-emerald-400/25">
                <IconCheck className="h-4 w-4" />
              </span>
              <span>
                <strong className="text-white">No core deposit:</strong> $0.00 core charge waived on every order.
              </span>
            </div>
            <div className="flex items-center gap-2.5 text-neutral-200">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#facc15]/15 text-[#facc15] ring-1 ring-inset ring-[#facc15]/25">
                <IconShield className="h-4 w-4" />
              </span>
              <span>
                <strong className="text-white">VIN fitment lock:</strong> Specialists verify exact compatibility before dispatch.
              </span>
            </div>
            <div className="flex items-center gap-2.5 text-neutral-200">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#facc15]/15 text-[#facc15] ring-1 ring-inset ring-[#facc15]/25">
                <IconTruck className="h-4 w-4" />
              </span>
              <span>
                <strong className="text-white">Commercial &amp; home freight:</strong> Separate shipping &amp; billing supported.
              </span>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}

interface SectionCardProps {
  id?: string;
  headingId: string;
  stepNumber?: string;
  badge?: string;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  isComplete?: boolean;
  isLocked?: boolean;
  headerAction?: ReactNode;
  minimalHeader?: boolean;
  delay?: number;
  children: ReactNode;
}

export function SectionCard({
  id,
  headingId,
  stepNumber,
  badge,
  title,
  subtitle,
  icon,
  isComplete = false,
  isLocked = false,
  headerAction,
  minimalHeader = false,
  delay = 0,
  children,
}: SectionCardProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.section
      id={id}
      aria-labelledby={headingId}
      initial={reduceMotion ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, delay, ease: AUTOMOBILIC_EASE }}
      className="group relative overflow-hidden rounded-2xl border border-neutral-200/90 bg-white p-5 shadow-sm transition-shadow duration-300 hover:shadow-md sm:p-7"
      aria-disabled={isLocked}
    >
      {/* Subtle top status hairline */}
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-[3px] transition-colors duration-300 ${
          isComplete
            ? 'bg-gradient-to-r from-emerald-500 via-emerald-400 to-emerald-500'
            : 'bg-gradient-to-r from-[#facc15]/80 via-[#eab308]/40 to-transparent'
        }`}
      />

      <div
        aria-hidden={isLocked}
        className={`transition-all duration-300 ${isLocked ? 'pointer-events-none select-none blur-[2px] opacity-40' : ''}`}
      >
      {minimalHeader ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 pb-4">
          <h2 id={headingId} className="text-lg font-black tracking-tight text-neutral-900 sm:text-xl">
            {title}
          </h2>
          {headerAction && <div className="shrink-0">{headerAction}</div>}
        </div>
      ) : (
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-100 pb-4">
        <div className="flex items-start gap-3.5">
          <motion.div
            key={isComplete ? 'complete' : 'pending'}
            initial={reduceMotion ? false : { scale: 0.85, opacity: 0.7 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.25, ease: AUTOMOBILIC_EASE }}
            className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border text-xs font-black transition-colors ${
              isComplete
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-yellow-200 bg-yellow-50 text-[#8a6b00]'
            }`}
          >
            {isComplete ? <IconCheck className="h-5 w-5" /> : icon}
          </motion.div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-md bg-neutral-950 px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#facc15]">
                {stepNumber}
              </span>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#8a6b00]">
                {badge}
              </span>
              {isComplete && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                  <IconCheck className="h-3 w-3" /> Complete
                </span>
              )}
            </div>
            <h2
              id={headingId}
              className="mt-1.5 text-lg font-black tracking-tight text-neutral-900 sm:text-xl"
            >
              {title}
            </h2>
            <p className="mt-0.5 text-xs text-neutral-500">{subtitle}</p>
          </div>
        </div>

        {headerAction && <div className="shrink-0">{headerAction}</div>}
      </div>
      )}

      <div className="mt-5">
        <fieldset disabled={isLocked} className="m-0 min-w-0 border-0 p-0">
          {children}
        </fieldset>
      </div>
      </div>

      {isLocked && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/10 p-5" role="status">
          <div className="flex items-center gap-2.5 rounded-xl border border-neutral-200 bg-white/95 px-4 py-3 text-xs font-bold text-neutral-700 shadow-sm backdrop-blur-sm">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-yellow-50 text-[#8a6b00]">
              <IconLock className="h-4 w-4" />
            </span>
            Complete contact information to continue
          </div>
        </div>
      )}
    </motion.section>
  );
}

export function AnimatedPrice({
  value,
  className = '',
}: {
  value: number;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const formatted = `$${value.toFixed(2)}`;

  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={formatted}
        initial={reduceMotion ? false : { opacity: 0, y: -5 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reduceMotion ? undefined : { opacity: 0, y: 5 }}
        transition={{ duration: 0.2, ease: AUTOMOBILIC_EASE }}
        className={`inline-block tabular-nums ${className}`}
      >
        {formatted}
      </motion.span>
    </AnimatePresence>
  );
}

interface LiveCardPreviewProps {
  cardholderName: string;
  cardNumber: string;
  cardExpiry: string;
  cardCvv: string;
  brand: CardBrand;
  isFlipped: boolean;
}

export function LiveCardPreview({
  cardholderName,
  cardNumber,
  cardExpiry,
  cardCvv,
  brand,
  isFlipped,
}: LiveCardPreviewProps) {
  const reduceMotion = useReducedMotion();
  const digits = cardNumber.replace(/\D/g, '');
  const displayNumber =
    digits.length > 0
      ? cardNumber
      : '•••• •••• •••• ••••';
  const displayName = cardholderName.trim() || 'CARDHOLDER NAME';
  const displayExpiry = cardExpiry.trim() || 'MM/YY';
  const maskedCvv = cardCvv.length > 0 ? '•'.repeat(cardCvv.length) : '•••';

  return (
    <div className="w-full max-w-[340px] select-none [perspective:1000px]">
      <motion.div
        animate={{ rotateY: isFlipped && !reduceMotion ? 180 : 0 }}
        transition={{ duration: 0.55, ease: AUTOMOBILIC_EASE }}
        className="relative h-[186px] w-full [transform-style:preserve-3d]"
      >
        {/* Front Face */}
        <div className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[#161824] via-[#1f2437] to-neutral-950 p-5 text-white shadow-lg [backface-visibility:hidden]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-[#facc15]/15 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-[#facc15] via-[#eab308] to-transparent"
          />

          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {/* EMV Metallic Chip */}
              <div className="h-7 w-9 rounded-md border border-[#facc15]/40 bg-gradient-to-br from-[#fde047] via-[#eab308] to-[#a16207] p-1 shadow-inner">
                <div className="h-full w-full rounded-[3px] border border-neutral-950/25" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-400">
                Automobilic Pay
              </span>
            </div>

            <AnimatePresence mode="wait">
              <motion.span
                key={brand}
                initial={reduceMotion ? false : { opacity: 0, scale: 0.88 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduceMotion ? undefined : { opacity: 0, scale: 0.88 }}
                transition={{ duration: 0.2 }}
                className="rounded-md border border-[#facc15]/35 bg-[#facc15]/15 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#facc15]"
              >
                {brand === 'American Express' ? 'AMEX' : brand}
              </motion.span>
            </AnimatePresence>
          </div>

          <div className="relative z-10 my-2">
            <p className="font-mono text-base font-bold tracking-[0.16em] text-white sm:text-[17px]">
              {displayNumber}
            </p>
          </div>

          <div className="relative z-10 flex items-end justify-between gap-4">
            <div className="min-w-0">
              <span className="block text-[9px] font-semibold uppercase tracking-widest text-neutral-400">
                Card Holder
              </span>
              <span className="mt-0.5 block truncate text-xs font-extrabold uppercase tracking-wider text-neutral-100">
                {displayName}
              </span>
            </div>
            <div className="shrink-0 text-right">
              <span className="block text-[9px] font-semibold uppercase tracking-widest text-neutral-400">
                Expires
              </span>
              <span className="mt-0.5 block font-mono text-xs font-extrabold text-white">
                {displayExpiry}
              </span>
            </div>
          </div>
        </div>

        {/* Back Face (shown smoothly on CVV focus) */}
        <div className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-neutral-950 via-[#1b1f30] to-[#161824] py-5 text-white shadow-lg [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <div className="h-9 w-full bg-black/80" />
          <div className="px-5">
            <span className="block text-right text-[9px] font-bold uppercase tracking-widest text-neutral-400">
              Security Code (CVV)
            </span>
            <div className="mt-1 flex h-9 items-center justify-end rounded-lg bg-white/95 px-3 font-mono text-sm font-black tracking-[0.25em] text-neutral-950">
              {maskedCvv}
            </div>
          </div>
          <div className="flex items-center justify-between px-5 text-[10px] text-neutral-400">
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-400">
              <IconLock className="h-3 w-3" /> Encrypted
            </span>
            <span className="font-bold uppercase tracking-wider text-[#facc15]">
              {brand === 'American Express' ? 'AMEX' : brand}
            </span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
