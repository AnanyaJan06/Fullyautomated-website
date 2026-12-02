import type { Metadata } from 'next';
import { PartsRoutePage } from '@/components/parts/PartsRoutePage';

export const metadata: Metadata = {
  title: 'Shop Transmissions | Automobilic',
  description:
    'Browse replacement transmissions by vehicle make, model, and year.',
  alternates: { canonical: '/parts/transmissions' },
};

export default function TransmissionsPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <PartsRoutePage searchParams={searchParams} defaultPartType="transmission" />;
}
