import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { Part, IPart } from '../models/Part.model';
import { ApiResponse } from '../utils/ApiResponse';

type CreatePartBody = Partial<Pick<IPart,
  'catalogId' | 'title' | 'description' | 'part' | 'partType' | 'trim' | 'year' | 'make' | 'model' | 'currency' | 'availability' | 'productType' | 'price' | 'condition' | 'images'
>>;

export const createPart = async (
  req: Request<unknown, unknown, Partial<CreatePartBody>>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      ApiResponse.error(res, 'Request body must be a JSON object.', 400);
      return;
    }

    // Pick allowed properties explicitly so client-supplied Mongo fields cannot
    // override generated identifiers or timestamps.
    const body = req.body as Record<string, unknown>;
    const partData: CreatePartBody = {
      catalogId: typeof body.catalogId === 'string' ? body.catalogId : typeof body.id === 'string' ? body.id : undefined,
      title: typeof body.title === 'string' ? body.title : undefined,
      description: req.body.description,
      part: req.body.part,
      partType: req.body.partType,
      year: req.body.year,
      make: req.body.make,
      model: req.body.model,
      trim: typeof body.trim === 'string' ? body.trim : undefined,
      currency: typeof body.currency === 'string' ? body.currency : 'USD',
      availability: body.availability === 'out of stock' || body.availability === 'backorder' ? body.availability : 'in stock',
      productType: typeof body.productType === 'string' ? body.productType : typeof body.product_type === 'string' ? body.product_type : undefined,
      price: req.body.price,
      condition: req.body.condition,
      images: req.body.images,
    };

    const part = await Part.create(partData);
    ApiResponse.success(res, { part }, 'Part created successfully.', 201);
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      const details = Object.values(error.errors).map((validationError) => ({
        field: validationError.path,
        message: validationError.message,
      }));
      res.status(400).json({
        success: false,
        message: 'Part data is invalid.',
        errors: details,
      });
      return;
    }

    if (error instanceof mongoose.Error.CastError) {
      ApiResponse.error(res, `Invalid value for ${error.path}.`, 400);
      return;
    }

    next(error);
  }
};
