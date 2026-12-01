'use client';

import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState, type FocusEvent, type MouseEvent } from 'react';

function MenuIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-[21px] w-[21px]">
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}

export function CategoryDropdown() {
  const [open, setOpen] = useState(false);
  const reduceMotion = useReducedMotion();

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setOpen(false);
    }
  }

  function handleMouseLeave(event: MouseEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(document.activeElement)) {
      setOpen(false);
    }
  }

  return (
    <div
      className="relative hidden shrink-0 lg:block"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={handleMouseLeave}
      onFocus={() => setOpen(true)}
      onBlur={handleBlur}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls="browse-categories-menu"
        onClick={() => setOpen((current) => !current)}
        className="flex h-full min-h-[46px] min-w-[238px] items-center justify-between gap-5 bg-[#facc15] px-5 text-xs font-extrabold uppercase tracking-wide text-neutral-950 transition hover:bg-[#eab308] focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-neutral-950 sm:min-h-[48px]"
      >
        <span className="flex items-center gap-3">
          <MenuIcon />
          Browse Categories
        </span>
        <motion.svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.2 }}
          className="h-3.5 w-3.5"
        >
          <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </motion.svg>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id="browse-categories-menu"
            initial={reduceMotion ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.24, ease: 'easeOut' }}
            className="absolute left-0 top-full z-50 min-w-full origin-top overflow-hidden rounded-b-lg border border-neutral-200 bg-white py-2 text-neutral-900 shadow-xl"
          >
            <Link href="/parts?partType=engine" onClick={() => setOpen(false)} className="block px-5 py-3 text-sm font-semibold transition-colors hover:bg-neutral-100 focus-visible:bg-neutral-100 focus-visible:outline-none">Engines</Link>
            <Link href="/parts?partType=transmission" onClick={() => setOpen(false)} className="block px-5 py-3 text-sm font-semibold transition-colors hover:bg-neutral-100 focus-visible:bg-neutral-100 focus-visible:outline-none">Transmissions</Link>
            <Link href="/#categories" onClick={() => setOpen(false)} className="block px-5 py-3 text-sm font-semibold transition-colors hover:bg-neutral-100 focus-visible:bg-neutral-100 focus-visible:outline-none">All Categories</Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
