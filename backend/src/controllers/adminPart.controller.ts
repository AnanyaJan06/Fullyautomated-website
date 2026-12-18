import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { IPart, Part, PartCondition, PartType } from '../models/Part.model';
import { ApiResponse } from '../utils/ApiResponse';

const PART_TYPES: readonly PartType[] = ['engine', 'transmission'];
const CONDITIONS: readonly PartCondition[] = ['new', 'refurbished', 'used'];
const MAX_IMAGES = 8;

type ValidatedPart = Pick<IPart, 'part' | 'partType' | 'make' | 'model' | 'year' | 'condition' | 'description' | 'images' | 'price'>;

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

  const part = text('part', 140, true);
  const make = text('make', 80, true);
  const model = text('model', 100, true);
  const description = text('description', 5000, false);
  if (!part || part.length < 2) return { error: 'Part name must be between 2 and 140 characters.' };
  if (!make) return { error: 'Make is required and must be 80 characters or fewer.' };
  if (!model) return { error: 'Model is required and must be 100 characters or fewer.' };
  if (typeof body.partType !== 'string' || !PART_TYPES.includes(body.partType as PartType)) {
    return { error: 'Part type must be engine or transmission.' };
  }
  if (!Number.isSafeInteger(body.year) || Number(body.year) < 1886 || Number(body.year) > 2100) {
    return { error: 'Year must be a whole number between 1886 and 2100.' };
  }
  if (typeof body.condition !== 'string' || !CONDITIONS.includes(body.condition as PartCondition)) {
    return { error: 'Condition must be new, refurbished, or used.' };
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
      part,
      partType: body.partType as PartType,
      make,
      model,
      year: Number(body.year),
      condition: body.condition as PartCondition,
      description: description ?? '',
      images: [...new Set(normalizedImages)],
      price: body.price,
    },
  };
}

function serializePart(part: { _id: unknown } & ValidatedPart & { createdAt: Date; updatedAt: Date }) {
  return {
    id: String(part._id),
    part: part.part,
    partType: part.partType,
    make: part.make,
    model: part.model,
    year: part.year,
    condition: part.condition,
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
    }).select('part partType make model year condition description images price createdAt updatedAt');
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
