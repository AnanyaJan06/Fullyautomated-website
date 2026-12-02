interface FaqCategory {
  id: string;
  title: string;
  items: { question: string; answer: string }[];
}

export function FaqAccordion({ categories }: { categories: FaqCategory[] }) {
  return (
    <div className="grid grid-cols-1 gap-x-16 gap-y-16 md:grid-cols-2 lg:gap-x-24 lg:gap-y-20 xl:gap-x-28 xl:gap-y-24">
      {categories.map((category, categoryIndex) => (
        <section key={category.id} id={category.id} className="scroll-mt-24">
          <h2 className="mb-6 border-b border-neutral-200 pb-3 text-lg font-extrabold uppercase tracking-tight text-neutral-950 sm:text-xl">
            <span className="mr-2 text-[#9b7800]">{String(categoryIndex + 1).padStart(2, '0')}.</span>
            {category.title}
          </h2>
          <div className="space-y-6">
            {category.items.map((item) => (
              <article key={item.question}>
                <h3 className="text-sm font-bold leading-6 text-neutral-700 sm:text-[15px]">
                  {item.question}
                </h3>
                <p className="mt-1 text-sm leading-6 text-neutral-600">
                  {item.answer}
                </p>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
