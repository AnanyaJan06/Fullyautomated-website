import type { Metadata } from 'next';
import { PartsRoutePage } from '@/components/parts/PartsRoutePage';

export const metadata: Metadata = {
  title: 'Shop Auto Parts | Automobilic',
  description:
    'Browse auto parts, engines, and transmissions with vehicle fitment filtering and sorting.',
  alternates: { canonical: '/parts' },
};

export default function PartsListingPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <PartsRoutePage searchParams={searchParams} />;
}
