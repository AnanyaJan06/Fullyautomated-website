import type { Metadata } from 'next';
import PartDetailsPage from '@/components/parts/PartDetailsPage';
import { generatePartMetadata } from '@/lib/partDetails';

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  return generatePartMetadata(slug);
}

export default async function PartPage({ params }: PageProps) {
  const { slug } = await params;
  return <PartDetailsPage slug={slug} />;
}
