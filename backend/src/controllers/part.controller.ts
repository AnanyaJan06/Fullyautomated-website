import { Request, Response, NextFunction } from 'express';
import mongoose, { FilterQuery } from 'mongoose';
import { Part, IPart, PartType } from '../models/Part.model';
import { ApiResponse } from '../utils/ApiResponse';

const DEFAULT_PAGE_SIZE = 12;
const MAX_PAGE_SIZE = 24;
const MAX_PAGE_NUMBER = 10_000;
const MAX_SEARCH_LENGTH = 100;
const PART_FIELDS = 'catalogId title part partType make model trim year currency availability condition productType description images price createdAt updatedAt';
type PartSearchDocument = Pick<
  IPart,
  'catalogId' | 'title' | 'part' | 'partType' | 'make' | 'model' | 'trim' | 'year' | 'currency' | 'availability' | 'productType' | 'condition' | 'description' | 'images' | 'price' | 'createdAt' | 'updatedAt'
> & { _id: unknown };

const SEARCHABLE_PART_TYPES = ['engine', 'transmission'] as const;
const VALID_SORT_OPTIONS = [
  'newest',
  'price-asc',
  'price-desc',
  'year-desc',
  'year-asc',
  'name-asc',
] as const;
export type PartSortOption = (typeof VALID_SORT_OPTIONS)[number];

function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseNaturalLanguageQuery(query: string): {
  partType?: PartType;
  condition?: 'new' | 'refurbished' | 'used';
  terms: string[];
} {
  const partTypes: Record<string, PartType> = {
    engine: 'engine',
    engines: 'engine',
    transmission: 'transmission',
    transmissions: 'transmission',
    gearbox: 'transmission',
    gearboxes: 'transmission',
  };
  const conditions: Record<string, 'new' | 'refurbished' | 'used'> = {
    new: 'new',
    used: 'used',
    refurbished: 'refurbished',
    refurb: 'refurbished',
    remanufactured: 'refurbished',
    reconditioned: 'refurbished',
  };
  const ignoredWords = new Set([
    'a', 'an', 'and', 'auto', 'car', 'find', 'for', 'me', 'of', 'part', 'parts',
    'please', 'search', 'show', 'the', 'with', 'looking', 'need', 'want',
  ]);
  const tokens = query.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  let partType: PartType | undefined;
  let condition: 'new' | 'refurbished' | 'used' | undefined;
  const terms: string[] = [];

  for (const token of tokens) {
    if (partTypes[token]) {
      partType = partTypes[token];
    } else if (conditions[token]) {
      condition = conditions[token];
    } else if (!ignoredWords.has(token)) {
      terms.push(token);
    }
  }

  return { partType, condition, terms };
}

const DEFAULT_PART_IMAGES: Record<PartType, string[]> = {
  engine: [
    '/images/parts/engine-assembly-1.svg',
    '/images/parts/engine-assembly-2.svg',
    '/images/parts/engine-assembly-3.svg',
    '/images/gearup-hero-1.webp',
  ],
  transmission: [
    '/images/parts/transmission-assembly-1.svg',
    '/images/parts/transmission-assembly-2.svg',
    '/images/parts/transmission-assembly-3.svg',
    '/images/gearup-hero-2.webp',
  ],
};

function resolvePartImages(doc: PartSearchDocument): string[] {
  const validImages = Array.isArray(doc.images)
    ? doc.images.map((img) => (typeof img === 'string' ? img.trim() : '')).filter(Boolean)
    : [];

  if (validImages.length > 0) {
    return validImages;
  }

  return DEFAULT_PART_IMAGES[doc.partType] ?? DEFAULT_PART_IMAGES.engine;
}

function serializePart(doc: PartSearchDocument) {
  return {
    id: String(doc._id),
    catalogId: doc.catalogId || `AUTO${String(doc._id).slice(-6).toUpperCase()}`,
    title: doc.title || [doc.part, doc.year, doc.make, doc.model, doc.trim].filter(Boolean).join(' - '),
    part: doc.part,
    partType: doc.partType,
    make: doc.make,
    model: doc.model,
    trim: doc.trim || '',
    year: doc.year,
    currency: doc.currency || 'USD',
    availability: doc.availability || 'in stock',
    productType: doc.productType || 'Auto Parts & Accessories',
    product_type: doc.productType || 'Auto Parts & Accessories',
    condition: doc.condition,
    description: doc.description || '',
    images: resolvePartImages(doc),
    price: doc.price,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export const getPartSearchOptions = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const readParam = (key: string): string | null => {
      const value = req.query[key];
      if (value === undefined) return '';
      return typeof value === 'string' ? value.trim() : null;
    };

    const rawPartType = readParam('partType');
    const rawMake = readParam('make');
    const rawModel = readParam('model');
    if (rawPartType === null || rawMake === null || rawModel === null) {
      ApiResponse.error(res, 'Search option parameters must each be a single string value.', 400);
      return;
    }

    if (rawPartType && !(SEARCHABLE_PART_TYPES as readonly string[]).includes(rawPartType)) {
      ApiResponse.error(res, 'Part type must be engine or transmission.', 400);
      return;
    }
    if ([rawMake, rawModel].some((value) => value.length > MAX_SEARCH_LENGTH)) {
      ApiResponse.error(res, `Search filters cannot exceed ${MAX_SEARCH_LENGTH} characters.`, 400);
      return;
    }
    if (rawModel && !rawMake) {
      ApiResponse.error(res, 'Select a make before requesting models or years.', 400);
      return;
    }

    const baseFilter: FilterQuery<IPart> = rawPartType
      ? { partType: rawPartType as PartType }
      : {};
    res.set('Cache-Control', 'public, max-age=15, stale-while-revalidate=60');

    if (rawModel) {
      const years = await Part.distinct('year', { ...baseFilter, make: rawMake, model: rawModel });
      ApiResponse.success(res, { years: (years as number[]).sort((a, b) => b - a) }, 'Available years loaded.');
      return;
    }

    if (rawMake) {
      const models = await Part.distinct('model', { ...baseFilter, make: rawMake });
      ApiResponse.success(res, { models: (models as string[]).sort((a, b) => a.localeCompare(b)) }, 'Available models loaded.');
      return;
    }

    const makes = await Part.distinct('make', baseFilter);
    ApiResponse.success(res, { makes: (makes as string[]).sort((a, b) => a.localeCompare(b)) }, 'Available makes loaded.');
  } catch (error) {
    next(error);
  }
};

export const getPartById = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = req.params.id;
    if (typeof id !== 'string' || !mongoose.Types.ObjectId.isValid(id)) {
      ApiResponse.error(res, 'Part not found.', 404);
      return;
    }

    const part = await Part.findById(id).select(PART_FIELDS).lean<PartSearchDocument>();
    if (!part) {
      ApiResponse.error(res, 'Part not found.', 404);
      return;
    }

    ApiResponse.success(res, serializePart(part), 'Part details loaded.');
  } catch (error) {
    next(error);
  }
};

export const searchParts = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const getParam = (primary: string, alias?: string): string | null => {
      const value = req.query[primary] ?? (alias ? req.query[alias] : undefined);
      if (value === undefined) return '';
      return typeof value === 'string' ? value.trim() : null;
    };

    const rawPartType = getParam('partType');
    const rawMake = getParam('make');
    const rawModel = getParam('model');
    const rawYear = getParam('year');
    const rawCondition = getParam('condition');
    const rawQuery = getParam('q', 'search');
    const rawMinPrice = getParam('minPrice');
    const rawMaxPrice = getParam('maxPrice');
    const rawSort = getParam('sort');
    const rawPage = getParam('page');
    const rawLimit = getParam('limit');
    const values = [
      rawPartType,
      rawMake,
      rawModel,
      rawYear,
      rawCondition,
      rawQuery,
      rawMinPrice,
      rawMaxPrice,
      rawSort,
      rawPage,
      rawLimit,
    ];

    if (values.some((value) => value === null)) {
      ApiResponse.error(res, 'Search parameters must each be a single string value.', 400);
      return;
    }

    const partType = rawPartType as string;
    const make = rawMake as string;
    const model = rawModel as string;
    const year = rawYear as string;
    const condition = rawCondition as string;
    const q = rawQuery as string;
    const minPriceValue = rawMinPrice as string;
    const maxPriceValue = rawMaxPrice as string;
    const sortValue = (rawSort as string).toLowerCase();
    const pageValue = rawPage as string;
    const limitValue = rawLimit as string;

    if ([partType, make, model, year, condition, q].some((value) => value.length > MAX_SEARCH_LENGTH)) {
      ApiResponse.error(res, `Search filters cannot exceed ${MAX_SEARCH_LENGTH} characters.`, 400);
      return;
    }

    if (partType && !(SEARCHABLE_PART_TYPES as readonly string[]).includes(partType)) {
      ApiResponse.error(res, 'Part type must be engine or transmission.', 400);
      return;
    }

    if (sortValue && !(VALID_SORT_OPTIONS as readonly string[]).includes(sortValue)) {
      ApiResponse.error(
        res,
        `Sort must be one of: ${VALID_SORT_OPTIONS.join(', ')}.`,
        400
      );
      return;
    }

    const page = pageValue ? Number(pageValue) : 1;
    const requestedLimit = limitValue ? Number(limitValue) : DEFAULT_PAGE_SIZE;
    if (!Number.isSafeInteger(page) || page < 1 || page > MAX_PAGE_NUMBER) {
      ApiResponse.error(res, `Page must be an integer between 1 and ${MAX_PAGE_NUMBER}.`, 400);
      return;
    }
    if (!Number.isSafeInteger(requestedLimit) || requestedLimit < 1) {
      ApiResponse.error(res, 'Limit must be a positive integer.', 400);
      return;
    }
    const pageSize = Math.min(requestedLimit, MAX_PAGE_SIZE);

    let parsedYear: number | undefined;
    if (year) {
      parsedYear = Number(year);
      if (!Number.isInteger(parsedYear) || parsedYear < 1886 || parsedYear > 2100) {
        ApiResponse.error(res, 'Year must be a whole number between 1886 and 2100.', 400);
        return;
      }
    }

    let parsedMinPrice: number | undefined;
    if (minPriceValue) {
      parsedMinPrice = Number(minPriceValue);
      if (!Number.isFinite(parsedMinPrice) || parsedMinPrice < 0) {
        ApiResponse.error(res, 'Minimum price must be a non-negative number.', 400);
        return;
      }
    }

    let parsedMaxPrice: number | undefined;
    if (maxPriceValue) {
      parsedMaxPrice = Number(maxPriceValue);
      if (!Number.isFinite(parsedMaxPrice) || parsedMaxPrice < 0) {
        ApiResponse.error(res, 'Maximum price must be a non-negative number.', 400);
        return;
      }
    }

    if (
      parsedMinPrice !== undefined &&
      parsedMaxPrice !== undefined &&
      parsedMinPrice > parsedMaxPrice
    ) {
      ApiResponse.error(res, 'Minimum price cannot be greater than maximum price.', 400);
      return;
    }

    const normalizedCondition = condition.toLowerCase();
    if (condition && !['new', 'refurbished', 'used'].includes(normalizedCondition)) {
      ApiResponse.error(res, 'Condition must be new, refurbished, or used.', 400);
      return;
    }

    const parsedQuery = parseNaturalLanguageQuery(q);
    const resolvedPartType = (partType as PartType | '') || parsedQuery.partType;
    const resolvedCondition = normalizedCondition || parsedQuery.condition || '';

    const andConditions: FilterQuery<IPart>[] = [];

    if (resolvedPartType) {
      andConditions.push({ partType: resolvedPartType });
    }

    if (make) {
      andConditions.push({ make });
    }

    if (model) {
      andConditions.push({ model });
    }

    if (parsedYear !== undefined) {
      andConditions.push({ year: parsedYear });
    }

    if (resolvedCondition) {
      andConditions.push({ condition: resolvedCondition });
    }

    if (parsedMinPrice !== undefined || parsedMaxPrice !== undefined) {
      const priceFilter: Record<string, number> = {};
      if (parsedMinPrice !== undefined) priceFilter.$gte = parsedMinPrice;
      if (parsedMaxPrice !== undefined) priceFilter.$lte = parsedMaxPrice;
      andConditions.push({ price: priceFilter });
    }

    for (const term of parsedQuery.terms) {
      const regex = new RegExp(escapeRegex(term), 'i');
      andConditions.push({
        $or: [
          { part: regex },
          { title: regex },
          { catalogId: regex },
          { make: regex },
          { model: regex },
          { trim: regex },
          { description: regex },
        ],
      });
    }

    const mongoFilter: FilterQuery<IPart> =
      andConditions.length > 0 ? { $and: andConditions } : {};

    const resolvedSort: PartSortOption = (sortValue as PartSortOption) || 'newest';
    let mongoSort: Record<string, 1 | -1>;
    switch (resolvedSort) {
      case 'price-asc':
        mongoSort = { price: 1, _id: -1 };
        break;
      case 'price-desc':
        mongoSort = { price: -1, _id: 1 };
        break;
      case 'year-desc':
        mongoSort = { year: -1, createdAt: -1, _id: -1 };
        break;
      case 'year-asc':
        mongoSort = { year: 1, createdAt: -1, _id: -1 };
        break;
      case 'name-asc':
        mongoSort = { title: 1, part: 1, _id: -1 };
        break;
      case 'newest':
      default:
        mongoSort =
          !sortValue && andConditions.length > 0
            ? { year: -1, createdAt: -1, _id: -1 }
            : { createdAt: -1, _id: -1 };
        break;
    }

    const totalMatchesQuery = andConditions.length === 0
      ? Promise.resolve<number | null>(null)
      : Part.countDocuments(mongoFilter);
    const [matchingDocs, totalInCollection, filteredCount] = await Promise.all([
      Part.find(mongoFilter)
        .select(PART_FIELDS)
        .sort(mongoSort)
        .skip((page - 1) * pageSize)
        .limit(pageSize + 1)
        .lean(),
      Part.estimatedDocumentCount(),
      totalMatchesQuery,
    ]);

    const hasNextPage = matchingDocs.length > pageSize;
    const parts = matchingDocs.slice(0, pageSize).map(serializePart);
    const totalMatches = filteredCount ?? totalInCollection;
    const existsInCollection = totalMatches > 0;

    // When an exact multi-filter search returns 0 results, provide closely related parts from the DB collection
    let suggestions: ReturnType<typeof serializePart>[] = [];
    if (!existsInCollection && andConditions.length > 0) {
      const suggestionOr: FilterQuery<IPart>[] = [];
      if (make && model) {
        suggestionOr.push({ make, model });
      }
      if (make) {
        suggestionOr.push({ make });
      }

      if (suggestionOr.length > 0) {
        const suggestionFilter: FilterQuery<IPart> = {
          $or: suggestionOr,
        };
        if (resolvedPartType) {
          suggestionFilter.partType = resolvedPartType;
        }
        const relatedDocs = await Part.find(suggestionFilter)
          .select(PART_FIELDS)
          .sort({ year: -1 })
          .limit(4)
          .lean();
        suggestions = relatedDocs.map(serializePart);
      }
    }

    const message = existsInCollection
      ? `Found ${totalMatches} matching part${totalMatches === 1 ? '' : 's'} in the database parts collection.`
      : 'This part was not found in the database parts collection for the selected filters.';

    ApiResponse.success(
      res,
      {
        existsInCollection,
        count: totalMatches,
        countIsEstimate: andConditions.length === 0,
        totalInCollection,
        filters: {
          partType: resolvedPartType || undefined,
          make: make || undefined,
          model: model || undefined,
          year: parsedYear,
          condition: resolvedCondition || undefined,
          q: q || undefined,
          minPrice: parsedMinPrice,
          maxPrice: parsedMaxPrice,
          sort: resolvedSort,
        },
        pagination: {
          page,
          pageSize,
          hasNextPage,
        },
        parts,
        suggestions,
      },
      message
    );
  } catch (error) {
    next(error);
  }
};
