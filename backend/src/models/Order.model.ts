import mongoose, { HydratedDocument, Schema, Types } from 'mongoose';
import { PartCondition } from './Part.model';
import { CustomerAccountType, WarrantyPlanType } from './Cart.model';

export type OrderStatus =
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PaymentMethodType = 'paypal' | 'card' | 'invoice' | 'financing';
export type PaymentStatusType = 'pending' | 'paid' | 'failed' | 'refunded';
export type CardBrandType =
  | 'Visa'
  | 'Mastercard'
  | 'American Express'
  | 'Discover'
  | 'Card';

export interface IOrderPaymentDetails {
  cardholderName?: string;
  cardBrand?: CardBrandType;
  cardLast4?: string;
  expiryMonth?: string;
  expiryYear?: string;
  poNumber?: string;
  paypalOrderId?: string;
  paypalCaptureId?: string;
  paypalPayerId?: string;
  paypalPayerEmail?: string;
  paypalStatus?: string;
  paidAt?: Date;
}

export interface IOrderCustomer {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  alternatePhone?: string;
  companyName?: string;
  accountType: CustomerAccountType;
  orderNotes?: string;
}

export interface IOrderAddress {
  firstName: string;
  lastName: string;
  companyName?: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  deliveryInstructions?: string;
}

export interface IOrderItem {
  partId: string;
  catalogId?: string;
  title?: string;
  part: string;
  partType?: string;
  sku: string;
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
  lineSubtotal: number;
}

export interface IOrderSummary {
  totalQuantity: number;
  partsSubtotal: number;
  warrantyTotal: number;
  premiumLaborWarrantyCost?: number;
  liftgateCost?: number;
  coreChargeTotal: number;
  shippingCost: number;
  grandTotal: number;
}

export interface IOrder {
  orderNumber: string;
  userId?: Types.ObjectId;
  sessionId: string;
  status: OrderStatus;
  shippingType: 'commercial' | 'residential';
  premiumLaborWarranty: boolean;
  liftgateRequired: boolean;
  paymentMethod: PaymentMethodType;
  paymentStatus: PaymentStatusType;
  paymentDetails?: IOrderPaymentDetails;
  customer: IOrderCustomer;
  shippingAddress: IOrderAddress;
  billingSameAsShipping: boolean;
  billingAddress: IOrderAddress;
  items: IOrderItem[];
  summary: IOrderSummary;
  createdAt: Date;
  updatedAt: Date;
}

export type OrderDocument = HydratedDocument<IOrder>;

const OrderCustomerSchema = new Schema<IOrderCustomer>(
  {
    firstName: { type: String, required: true, trim: true, maxlength: 80 },
    lastName: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160, index: true },
    phone: { type: String, required: true, trim: true, maxlength: 40 },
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

const OrderAddressSchema = new Schema<IOrderAddress>(
  {
    firstName: { type: String, required: true, trim: true, maxlength: 80 },
    lastName: { type: String, required: true, trim: true, maxlength: 80 },
    companyName: { type: String, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
    phone: { type: String, required: true, trim: true, maxlength: 40 },
    addressLine1: { type: String, required: true, trim: true, maxlength: 200 },
    addressLine2: { type: String, trim: true, maxlength: 200 },
    city: { type: String, required: true, trim: true, maxlength: 100 },
    state: { type: String, required: true, trim: true, maxlength: 100 },
    postalCode: { type: String, required: true, trim: true, maxlength: 30 },
    country: { type: String, required: true, trim: true, maxlength: 100 },
    deliveryInstructions: { type: String, trim: true, maxlength: 500 },
  },
  { _id: false }
);

const OrderItemSchema = new Schema<IOrderItem>(
  {
    catalogId: { type: String, trim: true, uppercase: true },
    title: { type: String, trim: true },
    partId: { type: String, required: true, trim: true },
    part: { type: String, required: true, trim: true },
    partType: { type: String, trim: true },
    sku: { type: String, required: true, trim: true },
    make: { type: String, trim: true },
    model: { type: String, trim: true },
    trim: { type: String, trim: true },
    year: { type: Number },
    currency: { type: String, trim: true, uppercase: true, default: 'USD' },
    availability: { type: String, trim: true, lowercase: true },
    productType: { type: String, trim: true },
    condition: {
      type: String,
      enum: ['new', 'refurbished', 'used'],
      default: 'new',
    },
    category: { type: String, trim: true },
    description: { type: String, trim: true },
    image: { type: String, trim: true },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    vin: { type: String, trim: true, uppercase: true },
    warrantyPlan: {
      type: String,
      enum: ['standard', 'extended_3yr', 'lifetime_pro'],
      default: 'standard',
    },
    warrantyPrice: { type: Number, default: 0, min: 0 },
    lineSubtotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const OrderSummarySchema = new Schema<IOrderSummary>(
  {
    totalQuantity: { type: Number, required: true, min: 1 },
    partsSubtotal: { type: Number, required: true, min: 0 },
    warrantyTotal: { type: Number, required: true, min: 0 },
    premiumLaborWarrantyCost: { type: Number, default: 0, min: 0 },
    liftgateCost: { type: Number, default: 0, min: 0 },
    coreChargeTotal: { type: Number, required: true, default: 0, min: 0 },
    shippingCost: { type: Number, required: true, min: 0 },
    grandTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const OrderPaymentDetailsSchema = new Schema<IOrderPaymentDetails>(
  {
    cardholderName: { type: String, trim: true, maxlength: 120 },
    cardBrand: {
      type: String,
      enum: ['Visa', 'Mastercard', 'American Express', 'Discover', 'Card'],
    },
    cardLast4: { type: String, trim: true, maxlength: 4 },
    expiryMonth: { type: String, trim: true, maxlength: 2 },
    expiryYear: { type: String, trim: true, maxlength: 4 },
    poNumber: { type: String, trim: true, maxlength: 60 },
    paypalOrderId: { type: String, trim: true, maxlength: 80 },
    paypalCaptureId: { type: String, trim: true, maxlength: 80 },
    paypalPayerId: { type: String, trim: true, maxlength: 80 },
    paypalPayerEmail: { type: String, trim: true, lowercase: true, maxlength: 160 },
    paypalStatus: { type: String, trim: true, uppercase: true, maxlength: 40 },
    paidAt: { type: Date },
  },
  { _id: false }
);

const OrderSchema = new Schema<IOrder>(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
      index: true,
    },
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
    status: {
      type: String,
      enum: ['confirmed', 'processing', 'shipped', 'delivered', 'cancelled'],
      default: 'confirmed',
    },
    shippingType: {
      type: String,
      enum: ['commercial', 'residential'],
      default: 'commercial',
    },
    premiumLaborWarranty: { type: Boolean, default: false },
    liftgateRequired: { type: Boolean, default: false },
    paymentMethod: {
      type: String,
      enum: ['paypal', 'card', 'invoice', 'financing'],
      default: 'paypal',
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
    },
    paymentDetails: {
      type: OrderPaymentDetailsSchema,
      default: undefined,
    },
    customer: {
      type: OrderCustomerSchema,
      required: true,
    },
    shippingAddress: {
      type: OrderAddressSchema,
      required: true,
    },
    billingSameAsShipping: {
      type: Boolean,
      default: false,
    },
    billingAddress: {
      type: OrderAddressSchema,
      required: true,
    },
    items: {
      type: [OrderItemSchema],
      required: true,
      validate: {
        validator: (items: IOrderItem[]) => Array.isArray(items) && items.length > 0,
        message: 'Order must contain at least one item.',
      },
    },
    summary: {
      type: OrderSummarySchema,
      required: true,
    },
  },
  {
    timestamps: true,
    collection: 'orders',
  }
);

OrderSchema.index({ createdAt: -1 });
OrderSchema.index({ 'paymentDetails.paypalOrderId': 1 }, { unique: true, sparse: true });
OrderSchema.index({ 'paymentDetails.paypalCaptureId': 1 }, { sparse: true });
OrderSchema.index({ status: 1, createdAt: -1, _id: -1 });

export const Order = mongoose.model<IOrder>('Order', OrderSchema);
