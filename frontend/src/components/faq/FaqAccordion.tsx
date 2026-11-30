'use client';

import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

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

export function FaqAccordion({ categories }: { categories: FaqCategory[] }) {
  const [openItems, setOpenItems] = useState<Set<string>>(() => new Set(['fitment-vin-0']));
  const reduceMotion = useReducedMotion();

  function toggleItem(itemId: string) {
    setOpenItems((current) => {
      const next = new Set(current);
      if (next.has(itemId)) next.delete(itemId);
      else next.add(itemId);
      return next;
    });
  }

  return (
    <div className="mt-10 space-y-8">
      {categories.map((category) => (
        <section
          key={category.id}
          id={category.id}
          className="animate-fade-up scroll-mt-24 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8"
        >
          <div className="border-b border-neutral-100 pb-4">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#806000]">
              {category.badge}
            </span>
            <h2 className="mt-1 text-xl font-black text-neutral-900 sm:text-2xl">
              {category.title}
            </h2>
            <p className="mt-1 text-xs text-neutral-500 sm:text-sm">
              {category.description}
            </p>
          </div>

          <div className="mt-4 divide-y divide-neutral-100">
            {category.items.map((item, index) => {
              const itemId = `${category.id}-${index}`;
              const answerId = `faq-answer-${itemId}`;
              const isOpen = openItems.has(itemId);

              return (
                <div key={itemId} className="py-4">
                  <h3>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={answerId}
                      onClick={() => toggleItem(itemId)}
                      className="flex w-full cursor-pointer items-center justify-between gap-4 text-left text-sm font-bold text-neutral-900 transition-colors hover:text-[#806000] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#eab308] sm:text-base"
                    >
                      <span>{item.question}</span>
                      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-700 transition-all duration-200 ${isOpen ? 'rotate-180 bg-[#facc15] text-neutral-950' : ''}`}>
                        <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5">
                          <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
                    </button>
                  </h3>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key={answerId}
                        id={answerId}
                        initial={reduceMotion ? false : { height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={reduceMotion
                          ? { duration: 0 }
                          : { height: { duration: 0.28, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] }, opacity: { duration: 0.2 } }}
                        className="overflow-hidden"
                      >
                        <p className="mt-3 pr-8 text-xs leading-6 text-neutral-600 sm:text-sm">
                          {item.answer}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
