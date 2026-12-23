import mongoose, { HydratedDocument, Schema, Types } from 'mongoose';
import { PartCondition } from './Part.model';

export type WarrantyPlanType = 'standard' | 'extended_3yr' | 'lifetime_pro';
export type CustomerAccountType = 'enthusiast' | 'mechanic_shop' | 'fleet';

export interface ICartCustomerInfo {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  alternatePhone?: string;
  companyName?: string;
  accountType?: CustomerAccountType;
  orderNotes?: string;
}

export interface ICartItem {
  partId: string;
  catalogId?: string;
  title?: string;
  part: string;
  partType?: string;
  sku?: string;
  make?: string;
  model?: string;
  trim?: string;
  year?: number;
  currency?: string;
  availability?: string;
  productType?: string;
  condition: PartCondition;
  category?: string;
  description?: string;
  image?: string;
  price: number;
  quantity: number;
  vin?: string;
  warrantyPlan: WarrantyPlanType;
  warrantyPrice: number;
}

export interface ICart {
  userId?: Types.ObjectId;
  sessionId: string;
  items: ICartItem[];
  shippingType: 'commercial' | 'residential';
  premiumLaborWarranty?: boolean;
  liftgateRequired?: boolean;
  customerVin?: string;
  customerInfo?: ICartCustomerInfo;
  createdAt: Date;
  updatedAt: Date;
}

export type CartDocument = HydratedDocument<ICart>;

const CartCustomerInfoSchema = new Schema<ICartCustomerInfo>(
  {
    firstName: { type: String, trim: true, maxlength: 80 },
    lastName: { type: String, trim: true, maxlength: 80 },
    email: { type: String, trim: true, lowercase: true, maxlength: 160 },
    phone: { type: String, trim: true, maxlength: 40 },
    alternatePhone: { type: String, trim: true, maxlength: 40 },
    companyName: { type: String, trim: true, maxlength: 120 },
    accountType: {
      type: String,
      enum: ['enthusiast', 'mechanic_shop', 'fleet'],
      default: 'enthusiast',
    },
    orderNotes: { type: String, trim: true, maxlength: 1000 },
  },
  { _id: false }
);

const CartItemSchema = new Schema<ICartItem>(
  {
    catalogId: { type: String, trim: true, uppercase: true },
    title: { type: String, trim: true },
    partId: {
      type: String,
      required: true,
      trim: true,
    },
    part: {
      type: String,
      required: true,
      trim: true,
    },
    partType: {
      type: String,
      trim: true,
    },
    sku: {
      type: String,
      trim: true,
    },
    make: {
      type: String,
      trim: true,
    },
    model: {
      type: String,
      trim: true,
    },
    trim: { type: String, trim: true },
    year: {
      type: Number,
    },
    currency: { type: String, trim: true, uppercase: true, default: 'USD' },
    availability: { type: String, trim: true, lowercase: true },
    productType: { type: String, trim: true },
    condition: {
      type: String,
      enum: ['new', 'refurbished', 'used'],
      default: 'new',
    },
    category: {
      type: String,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    image: {
      type: String,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
    },
    vin: {
      type: String,
      trim: true,
      uppercase: true,
    },
    warrantyPlan: {
      type: String,
      enum: ['standard', 'extended_3yr', 'lifetime_pro'],
      default: 'standard',
    },
    warrantyPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { _id: false }
);

const CartSchema = new Schema<ICart>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      index: true,
      sparse: true,
    },
    sessionId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    items: {
      type: [CartItemSchema],
      default: [],
    },
    shippingType: {
      type: String,
      enum: ['commercial', 'residential'],
      default: 'commercial',
    },
    premiumLaborWarranty: { type: Boolean },
    liftgateRequired: { type: Boolean },
    customerVin: {
      type: String,
      trim: true,
      uppercase: true,
    },
    customerInfo: {
      type: CartCustomerInfoSchema,
      default: undefined,
    },
  },
  {
    timestamps: true,
    collection: 'carts',
  }
);

export const Cart = mongoose.model<ICart>('Cart', CartSchema);
