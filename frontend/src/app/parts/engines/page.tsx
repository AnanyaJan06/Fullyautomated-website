import type { Metadata } from 'next';
import { PartsRoutePage } from '@/components/parts/PartsRoutePage';

export const metadata: Metadata = {
  title: 'Shop Engines | Automobilic',
  description:
    'Browse replacement and performance engines by vehicle make, model, and year.',
  alternates: { canonical: '/parts/engines' },
};

export default function EnginesPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <PartsRoutePage searchParams={searchParams} defaultPartType="engine" />;
}
