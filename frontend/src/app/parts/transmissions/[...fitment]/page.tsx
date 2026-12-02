import {
  generateFitmentMetadata,
  PartsFitmentRoutePage,
} from '@/components/parts/PartsFitmentRoutePage';
import type { PartType } from '@/types';

const partType: PartType = 'transmission';

type PageProps = {
  params: Promise<{ fitment: string[] }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: PageProps) {
  const { fitment } = await params;
  return generateFitmentMetadata(partType, fitment);
}

export default function TransmissionFitmentPage({ params, searchParams }: PageProps) {
  return <PartsFitmentRoutePage partType={partType} params={params} searchParams={searchParams} />;
}
