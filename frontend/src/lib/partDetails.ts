import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { ApiError } from '@/lib/api';
import { createPartDetailsPath, getPartIdFromSlug } from '@/lib/partSlug';
import { partService } from '@/services/part.service';

export const loadPartBySlug = cache(async (slug: string) => {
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

export async function generatePartMetadata(slug: string): Promise<Metadata> {
  const part = await loadPartBySlug(slug);
  const fitment = [part.year, part.make, part.model].filter(Boolean).join(' ');

  return {
    title: `${part.title || part.part} | Automobilic`,
    description: `${part.part} for ${fitment}. Check fitment, product details, and current price at Automobilic.`,
    alternates: { canonical: createPartDetailsPath(part) },
  };
}
