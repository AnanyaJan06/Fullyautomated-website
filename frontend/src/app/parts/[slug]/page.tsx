import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';
import { PartImageGallery } from '@/components/home/PartImageGallery';
import { PartInformationTabs } from '@/components/parts/PartInformationTabs';
import { ProductPurchaseControls } from '@/components/parts/ProductPurchaseControls';
import { ProductBenefits } from '@/components/parts/ProductBenefits';
import { VehicleSearch } from '@/components/home/VehicleSearch';
import { ApiError } from '@/lib/api';
import { partService } from '@/services/part.service';
import { createPartSlug, createPartsPath, getPartIdFromSlug } from '@/lib/partSlug';
import type { PartType } from '@/types';

type PartPageProps = {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

function getFirstSearchParam(value: string | string[] | undefined): string {
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value) && typeof value[0] === 'string') return value[0].trim();
  return '';
}

const loadPart = cache(async (slug: string) => {
  const partId = getPartIdFromSlug(slug);
  if (!partId) notFound();

  try {
    const { data } = await partService.getPartById(partId);
    return data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
});

export async function generateMetadata({ params }: PartPageProps): Promise<Metadata> {
  const { slug } = await params;
  const part = await loadPart(slug);
  const fitment = [part.year, part.make, part.model].filter(Boolean).join(' ');

  return {
    title: `${part.part} | Automobilic`,
    description: `${part.part} for ${fitment}. Check fitment, product details, and current price at Automobilic.`,
    alternates: { canonical: `/parts/${createPartSlug(part)}` },
  };
}

export default async function PartDetailsPage({ params, searchParams }: PartPageProps) {
  const { slug } = await params;
  const part = await loadPart(slug);
  const query = searchParams ? await searchParams : {};
  const canonicalSlug = createPartSlug(part);
  if (slug !== canonicalSlug) {
    const queryString = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (typeof value === 'string') queryString.set(key, value);
      else if (Array.isArray(value)) value.forEach((item) => queryString.append(key, item));
    }
    const suffix = queryString.size ? `?${queryString.toString()}` : '';
    redirect(`/parts/${canonicalSlug}${suffix}`);
  }
  const fitment = [part.year, part.make, part.model].filter(Boolean).join(' ');
  const category = part.partType === 'transmission' ? 'Transmission' : 'Engine';
  const images = Array.isArray(part.images) ? part.images : [];
  const queryPartType = getFirstSearchParam(query.partType);
  const breadcrumbPartType: PartType | '' =
    queryPartType === 'engine' || queryPartType === 'transmission' ? queryPartType : '';
  const breadcrumbFilters = [
    ['partType', breadcrumbPartType],
    ['make', getFirstSearchParam(query.make)],
    ['model', getFirstSearchParam(query.model)],
    ['year', getFirstSearchParam(query.year)],
  ] as const;
  const activeBreadcrumbFilters = breadcrumbFilters.filter(([, value]) => Boolean(value));
  const isCategoryOnlyPath = activeBreadcrumbFilters.length === 1 && activeBreadcrumbFilters[0][0] === 'partType';

  return (
    <main className="min-h-[70vh] bg-neutral-50/70 pb-16">
      <div className="mx-auto max-w-[1800px] px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8">
        <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-xs font-medium text-neutral-500">
          <Link href="/" className="shrink-0 transition-colors hover:text-[#806000]">Home</Link>
          {isCategoryOnlyPath ? (
            <>
              <span aria-hidden="true" className="text-neutral-300">/</span>
              <Link href="/parts" className="shrink-0 transition-colors hover:text-[#806000]">Shop</Link>
              <span aria-hidden="true" className="text-neutral-300">/</span>
              <Link href={createPartsPath({ partType: breadcrumbPartType as PartType })} className="shrink-0 font-semibold text-neutral-900 transition-colors hover:text-[#806000]">
                {breadcrumbPartType === 'engine' ? 'Engines' : 'Transmissions'}
              </Link>
            </>
          ) : activeBreadcrumbFilters.length > 0 ? (
            activeBreadcrumbFilters.map(([key, value], index) => {
              const prefixFilters = activeBreadcrumbFilters.slice(0, index + 1);
              const prefixValue = (filterKey: string) =>
                prefixFilters.find(([currentKey]) => currentKey === filterKey)?.[1] ?? '';
              const path = createPartsPath({
                partType: breadcrumbPartType,
                make: prefixValue('make'),
                model: prefixValue('model'),
                year: prefixValue('year'),
              });
              const params = new URLSearchParams();
              if (!breadcrumbPartType) {
                for (const [filterKey, filterValue] of prefixFilters) {
                  if (filterKey !== 'partType') params.set(filterKey, filterValue);
                }
              }
              const href = params.size ? `${path}?${params.toString()}` : path;
              return (
                <span key={key} className="contents">
                  <span aria-hidden="true" className="text-neutral-300">/</span>
                  <Link href={href} className="shrink-0 lowercase transition-colors hover:text-[#806000]">
                    {value}
                  </Link>
                </span>
              );
            })
          ) : (
            <>
              <span aria-hidden="true" className="text-neutral-300">/</span>
              <Link href="/parts" className="shrink-0 transition-colors hover:text-[#806000]">Shop</Link>
            </>
          )}
          <span aria-hidden="true" className="text-neutral-300">/</span>
          <span className="font-semibold text-neutral-900" aria-current="page">{part.part}</span>
        </nav>

        <section className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-6">
          <aside className="min-w-0 lg:sticky lg:top-6">
            <VehicleSearch compact />
          </aside>

          <div className="min-w-0">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 2xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.15fr)_280px] 2xl:gap-6">
              <div className="min-w-0 rounded-xl border border-neutral-200 bg-white p-3 shadow-sm sm:p-5">
                <PartImageGallery
                  images={images}
                  title={part.part}
                  subtitle={`${fitment} - ${category}`}
                  fallbackMark={category}
                  priority
                  size="detail"
                />
              </div>

              <div className="min-w-0 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-7 2xl:border-0 2xl:bg-transparent 2xl:p-2 2xl:shadow-none">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-neutral-950 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">{part.condition}</span>
              <span className="rounded-md bg-[#fef9c3] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#806000]">{category}</span>
            </div>
            <h1 className="mt-3 sm:mt-4 break-words text-xl font-black leading-tight tracking-tight text-neutral-950 sm:text-2xl md:text-3xl">{part.part}</h1>
            <div className="mt-3 inline-flex max-w-full items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4 shrink-0"><path d="m5 10 3.2 3.2L15.5 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              <span className="truncate">Fits {fitment}</span>
            </div>
            <div className="mt-5 sm:mt-6 border-t border-neutral-200 pt-5">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-neutral-900">Product overview</h2>
              {part.description ? (
                <p className="mt-3 line-clamp-6 text-sm leading-6 text-neutral-600">{part.description.split(/\n\s*\n/)[0]}</p>
              ) : (
                <p className="mt-3 text-sm leading-6 text-neutral-500">Product information is not available yet.</p>
              )}
            </div>
            <div className="mt-5 sm:mt-6 grid grid-cols-2 gap-3 border-t border-neutral-200 pt-5 text-xs sm:grid-cols-3">
              <div className="min-w-0"><p className="font-semibold text-neutral-500">Make</p><p className="mt-1 break-words font-bold text-neutral-900">{part.make}</p></div>
              <div className="min-w-0"><p className="font-semibold text-neutral-500">Year</p><p className="mt-1 break-words font-bold text-neutral-900">{part.year}</p></div>
              <div className="min-w-0"><p className="font-semibold text-neutral-500">Model</p><p className="mt-1 break-words font-bold text-neutral-900">{part.model}</p></div>
            </div>
              </div>

              <aside className="min-w-0 h-fit overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm lg:col-span-2 2xl:col-span-1">
            <div className="p-4 sm:p-6 xl:p-3">
              <div className="flex justify-end">
                <p className="text-2xl sm:text-3xl font-black tracking-tight text-neutral-950">${part.price.toFixed(2)}</p>
              </div>
              <dl className="mt-5 divide-y divide-neutral-100 border-y border-neutral-100 text-xs">
                <div className="flex justify-between gap-3 py-3"><dt className="shrink-0 font-semibold text-neutral-600">Part type</dt><dd className="text-right text-neutral-800">{category}</dd></div>
                <div className="flex justify-between gap-3 py-3"><dt className="shrink-0 font-semibold text-neutral-600">Condition</dt><dd className="capitalize text-neutral-800">{part.condition}</dd></div>
                <div className="flex justify-between gap-3 py-3"><dt className="shrink-0 font-semibold text-neutral-600">Vehicle</dt><dd className="break-words text-right text-neutral-800">{fitment}</dd></div>
                <div className="flex justify-between gap-3 py-3"><dt className="shrink-0 font-semibold text-neutral-600">Shipping</dt><dd className="text-right font-semibold text-neutral-900">$80.00</dd></div>
              </dl>
              <div className="mt-5">
                <ProductPurchaseControls
                  item={{
                    partId: part.id,
                    part: part.part,
                    partType: part.partType,
                    make: part.make,
                    model: part.model,
                    year: part.year,
                    condition: part.condition,
                    category,
                    description: part.description,
                    image: images[0] ?? '',
                    price: part.price,
                    quantity: 1,
                  }}
                />
              </div>
              <ProductBenefits />
            </div>
              </aside>
            </div>

            <PartInformationTabs part={part} category={category} />
          </div>
        </section>
      </div>
    </main>
  );
}
