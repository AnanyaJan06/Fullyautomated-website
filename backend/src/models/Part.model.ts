import mongoose, { HydratedDocument, Schema } from 'mongoose';

export type PartCondition = 'new' | 'refurbished' | 'used';
export type PartType = 'engine' | 'transmission';
export type PartAvailability = 'in stock' | 'out of stock' | 'backorder';
export const DEFAULT_PART_PRODUCT_TYPE = 'Auto Parts & Accessories';

export interface IPart {
  catalogId: string;
  title: string;
  part: string;
  partType: PartType;
  make: string;
  model: string;
  trim?: string;
  year: number;
  currency: string;
  availability: PartAvailability;
  condition: PartCondition;
  productType: string;
  description?: string;
  images: string[];
  price: number;
  createdAt: Date;
  updatedAt: Date;
}

export type PartDocument = HydratedDocument<IPart>;
  
const PartSchema = new Schema<IPart>(
  {
    catalogId: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 40,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 250,
    },
    part: {
      type: String,
      required: true,
      trim: true,
    },
    partType: {
      type: String,
      enum: ['engine', 'transmission'],
      required: true,
    },
    make: {
      type: String,
      required: true,
      trim: true,
    },
    model: {
      type: String,
      required: true,
      trim: true,
    },
    trim: {
      type: String,
      trim: true,
      maxlength: 250,
    },
    year: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      required: true,
      enum: ['USD'],
      uppercase: true,
      default: 'USD',
    },
    availability: {
      type: String,
      required: true,
      enum: ['in stock', 'out of stock', 'backorder'],
      lowercase: true,
      default: 'in stock',
    },
    condition: {
      type: String,
      enum: ['new', 'refurbished', 'used'],
      default: 'new',
    },
    productType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
      default: DEFAULT_PART_PRODUCT_TYPE,
    },
    description: {
      type: String,
      trim: true,
    },
    images: {
      type: [String],
      default: [],
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    timestamps: true,
    collection: 'parts',
  }
);

PartSchema.pre('validate', function () {
  if (!this.catalogId && this._id) {
    this.catalogId = `AUTO${String(this._id).slice(-6).toUpperCase()}`;
  }
  if (!this.title?.trim()) {
    this.title = [this.part, this.year, this.make, this.model, this.trim]
      .filter((value) => value !== undefined && value !== null && String(value).trim())
      .join(' - ');
  }
});

PartSchema.index({ year: -1, createdAt: -1, _id: -1 });
PartSchema.index({ year: 1, createdAt: -1, _id: -1 });
PartSchema.index({ createdAt: -1, _id: -1 });
PartSchema.index({ price: 1, _id: -1 });
PartSchema.index({ part: 1, _id: -1 });
PartSchema.index({ make: 1, model: 1, year: 1 });
PartSchema.index({ partType: 1, make: 1, model: 1, year: 1 });
PartSchema.index({ catalogId: 1 }, { unique: true, sparse: true });
PartSchema.index({ availability: 1, partType: 1, make: 1, model: 1, year: 1 });

export const Part = mongoose.model<IPart>('Part', PartSchema);
