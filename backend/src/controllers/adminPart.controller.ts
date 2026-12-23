import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { DEFAULT_PART_PRODUCT_TYPE, IPart, Part, PartAvailability, PartCondition, PartType } from '../models/Part.model';
import { ApiResponse } from '../utils/ApiResponse';
import { classifyPartType } from '../utils/partType';

const PART_TYPES: readonly PartType[] = ['engine', 'transmission'];
const AVAILABILITIES: readonly PartAvailability[] = ['in stock', 'out of stock', 'backorder'];
const CONDITIONS: readonly PartCondition[] = ['new', 'refurbished', 'used'];
const MAX_IMAGES = 8;

type ValidatedPart = Omit<IPart, 'createdAt' | 'updatedAt' | 'catalogId'> & { catalogId?: string };

function validatePartInput(input: unknown): { data?: ValidatedPart; error?: string } {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { error: 'Provide the part details as a valid object.' };
  }
  const body = input as Record<string, unknown>;
  const text = (key: string, maxLength: number, required: boolean): string | undefined => {
    const value = body[key];
    if (typeof value !== 'string') return undefined;
    const cleaned = value.trim();
    if ((!cleaned && required) || cleaned.length > maxLength) return undefined;
    return cleaned;
  };

  const catalogId = text('catalogId', 40, false) ?? text('id', 40, false);
  const title = text('title', 250, false);
  const part = text('part', 140, true);
  const make = text('make', 80, true);
  const model = text('model', 100, true);
  const trim = text('trim', 250, false);
  const description = text('description', 5000, false);
  const rawProductType = body.productType ?? body.product_type;
  const productType = typeof rawProductType === 'string' && rawProductType.trim()
    ? rawProductType.trim()
    : DEFAULT_PART_PRODUCT_TYPE;
  const currency = typeof body.currency === 'string' && body.currency.trim()
    ? body.currency.trim().toUpperCase()
    : 'USD';
  if (!part || part.length < 2) return { error: 'Part name must be between 2 and 140 characters.' };
  if (!make) return { error: 'Make is required and must be 80 characters or fewer.' };
  if (!model) return { error: 'Model is required and must be 100 characters or fewer.' };
  const partType = typeof body.partType === 'string' && PART_TYPES.includes(body.partType as PartType)
    ? body.partType as PartType
    : classifyPartType(part, `${title || ''} ${description || ''}`);
  if (!partType) {
    return { error: 'Part type must be engine or transmission.' };
  }
  if (!Number.isSafeInteger(body.year) || Number(body.year) < 1886 || Number(body.year) > 2100) {
    return { error: 'Year must be a whole number between 1886 and 2100.' };
  }
  if (typeof body.condition !== 'string' || !CONDITIONS.includes(body.condition as PartCondition)) {
    return { error: 'Condition must be new, refurbished, or used.' };
  }
  const availability = typeof body.availability === 'string' && AVAILABILITIES.includes(body.availability.toLowerCase() as PartAvailability)
    ? body.availability.toLowerCase() as PartAvailability
    : body.availability === undefined
      ? 'in stock'
      : null;
  if (!availability) return { error: 'Availability must be in stock, out of stock, or backorder.' };
  if (currency !== 'USD') return { error: 'This storefront currently supports USD prices only.' };
  if (productType.length > 120) return { error: 'Product type must be 120 characters or fewer.' };
  if (catalogId !== undefined && (catalogId.length < 3 || catalogId.length > 40)) {
    return { error: 'Catalogue ID must be between 3 and 40 characters.' };
  }
  if (typeof body.price !== 'number' || !Number.isFinite(body.price) || body.price < 0 || body.price > 10_000_000) {
    return { error: 'Price must be a number between 0 and 10,000,000.' };
  }
  if (Math.round(body.price * 100) !== body.price * 100) {
    return { error: 'Price can have no more than two decimal places.' };
  }
  if (body.description !== undefined && (typeof body.description !== 'string' || body.description.trim().length > 5000)) {
    return { error: 'Description must be 5,000 characters or fewer.' };
  }
  if (body.images !== undefined && (!Array.isArray(body.images) || body.images.length > MAX_IMAGES)) {
    return { error: `Provide no more than ${MAX_IMAGES} image URLs.` };
  }

  const images = (Array.isArray(body.images) ? body.images : []) as unknown[];
  const normalizedImages: string[] = [];
  for (const item of images) {
    if (typeof item !== 'string' || item.trim().length > 2048) {
      return { error: 'Each image URL must be a string no longer than 2,048 characters.' };
    }
    const url = item.trim();
    if (!url) continue;
    const localImage = url.startsWith('/images/') && !url.startsWith('//') && !url.includes('..') && !url.includes('\\');
    let secureRemoteImage = false;
    try {
      secureRemoteImage = new URL(url).protocol === 'https:';
    } catch {
      // Local paths are allowed; invalid remote URL strings are rejected below.
    }
    if (!localImage && !secureRemoteImage) {
      return { error: 'Images must use a site /images/ path or a secure HTTPS URL.' };
    }
    normalizedImages.push(url);
  }

  return {
    data: {
      catalogId: catalogId?.toUpperCase(),
      title: title || [part, body.year, make, model, trim].filter(Boolean).join(' - '),
      part,
      partType,
      make,
      model,
      trim,
      year: Number(body.year),
      currency,
      availability,
      condition: body.condition as PartCondition,
      productType,
      description: description ?? '',
      images: [...new Set(normalizedImages)],
      price: body.price,
    },
  };
}

function serializePart(part: { _id: unknown } & Partial<ValidatedPart> & { createdAt: Date; updatedAt: Date }) {
  const partType = part.partType ?? 'engine';
  return {
    id: String(part._id),
    catalogId: part.catalogId || `AUTO${String(part._id).slice(-6).toUpperCase()}`,
    title: part.title || [part.part, part.year, part.make, part.model, part.trim].filter(Boolean).join(' - '),
    part: part.part,
    partType,
    make: part.make,
    model: part.model,
    trim: part.trim || '',
    year: part.year,
    currency: part.currency || 'USD',
    availability: part.availability || 'in stock',
    condition: part.condition,
    productType: part.productType || DEFAULT_PART_PRODUCT_TYPE,
    product_type: part.productType || DEFAULT_PART_PRODUCT_TYPE,
    description: part.description,
    images: part.images,
    price: part.price,
    createdAt: part.createdAt,
    updatedAt: part.updatedAt,
  };
}

export const createAdminPart = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = validatePartInput(req.body);
    if (result.error || !result.data) {
      ApiResponse.error(res, result.error || 'Invalid part information.', 400);
      return;
    }
    const part = await Part.create(result.data);
    res.set('Cache-Control', 'private, no-store');
    ApiResponse.success(res, { part: serializePart(part) }, 'Part added to the catalogue.', 201);
  } catch (error) {
    next(error);
  }
};

export const updateAdminPart = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    if (typeof id !== 'string' || !mongoose.Types.ObjectId.isValid(id)) {
      ApiResponse.error(res, 'Catalogue part not found.', 404);
      return;
    }
    const result = validatePartInput(req.body);
    if (result.error || !result.data) {
      ApiResponse.error(res, result.error || 'Invalid part information.', 400);
      return;
    }
    const part = await Part.findByIdAndUpdate(id, result.data, {
      new: true,
      runValidators: true,
    }).select('catalogId title part partType make model trim year currency availability condition productType description images price createdAt updatedAt');
    if (!part) {
      ApiResponse.error(res, 'Catalogue part not found.', 404);
      return;
    }
    res.set('Cache-Control', 'private, no-store');
    ApiResponse.success(res, { part: serializePart(part) }, 'Catalogue part updated.');
  } catch (error) {
    next(error);
  }
};
