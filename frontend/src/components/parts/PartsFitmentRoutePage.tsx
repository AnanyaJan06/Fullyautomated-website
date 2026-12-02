import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { partService } from '@/services/part.service';
import { createPartsPath, slugify } from '@/lib/partSlug';
import type { PartType } from '@/types';
import { PartsRoutePage } from '@/components/parts/PartsRoutePage';
import PartDetailsPage from '@/components/parts/PartDetailsPage';
import { generatePartMetadata } from '@/lib/partDetails';

async function resolveFitment(
  partType: PartType,
  segments: string[]
): Promise<{ make?: string; model?: string; year?: string }> {
  if (segments.length < 1 || segments.length > 3) notFound();

  const makeSlug = segments[0];
  const modelSlug = segments[1];
  const year = segments[2];
  let make = makeSlug.replace(/-/g, ' ');
  let model = modelSlug?.replace(/-/g, ' ');

  try {
    const makeOptions = await partService.getSearchOptions({ partType });
    make = makeOptions.data.makes?.find((option) => slugify(option) === makeSlug) ?? make;

    if (modelSlug) {
      const modelOptions = await partService.getSearchOptions({ partType, make });
      model = modelOptions.data.models?.find((option) => slugify(option) === modelSlug) ?? model;
    }
  } catch {
    // The listing handles API outages; readable slug values are a fallback for this request.
  }

  return { make, model, year };
}

export async function generateFitmentMetadata(
  partType: PartType,
  segments: string[]
): Promise<Metadata> {
  if (segments.length === 4) return generatePartMetadata(segments[3]);
  const fitment = await resolveFitment(partType, segments);
  const label = [fitment.year, fitment.make, fitment.model].filter(Boolean).join(' ');
  const category = partType === 'engine' ? 'Engines' : 'Transmissions';

  return {
    title: label ? `${category} for ${label} | Automobilic` : `Shop ${category} | Automobilic`,
    description: `Browse ${category.toLowerCase()} for ${label || 'your vehicle'} with vehicle fitment filtering.`,
    alternates: { canonical: createPartsPath({ partType, ...fitment }) },
  };
}

export async function PartsFitmentRoutePage({
  partType,
  params,
  searchParams,
}: {
  partType: PartType;
  params: Promise<{ fitment: string[] }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { fitment: segments } = await params;
  if (segments.length === 4) {
    return (
      <PartDetailsPage
        slug={segments[3]}
        pathname={`/parts/${partType === 'engine' ? 'engines' : 'transmissions'}/${segments.slice(0, 3).join('/')}`}
      />
    );
  }
  const pathFilters = await resolveFitment(partType, segments);

  return (
    <PartsRoutePage
      searchParams={searchParams}
      defaultPartType={partType}
      pathFilters={pathFilters}
    />
  );
}
