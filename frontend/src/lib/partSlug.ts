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

export function createPartSlug(part: Pick<DatabasePart, 'id' | 'part' | 'year'>): string {
  const name = slugify(`${part.part} ${part.year}`) || 'auto-part';
  return `${name}--${part.id}`;
}

export function getPartIdFromSlug(slug: string): string | null {
  return slug.match(/--([a-f\d]{24})$/i)?.[1] ?? null;
}
