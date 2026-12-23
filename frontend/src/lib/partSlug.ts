import type { DatabasePart } from '@/types';

export function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getPartTypePathSegment(partType: 'engine' | 'transmission'): string {
  return partType === 'engine' ? 'engines' : 'transmissions';
}

export function createPartsPath(filters: {
  partType?: 'engine' | 'transmission' | '';
  make?: string;
  model?: string;
  year?: string;
}): string {
  const segments: string[] = [];
  if (filters.partType) segments.push(getPartTypePathSegment(filters.partType));
  if (filters.make) segments.push(slugify(filters.make));
  if (filters.model) segments.push(slugify(filters.model));
  if (filters.year) segments.push(slugify(filters.year));
  return segments.length ? `/parts/${segments.join('/')}` : '/parts';
}

export function createPartSlug(part: Pick<DatabasePart, 'id' | 'part'> & Partial<Pick<DatabasePart, 'title'>>): string {
  const name = slugify(part.title || part.part) || 'auto-part';
  return `${name}--${part.id}`;
}

export function createPartDetailsPath(part: Pick<DatabasePart, 'id' | 'part' | 'partType' | 'make' | 'model' | 'year'>): string {
  const basePath = createPartsPath({
    partType: part.partType,
    make: part.make,
    model: part.model,
    year: String(part.year),
  });
  return `${basePath}/${createPartSlug(part)}`;
}

export function getPartIdFromSlug(slug: string): string | null {
  return slug.match(/--([a-f\d]{24})$/i)?.[1] ?? null;
}
