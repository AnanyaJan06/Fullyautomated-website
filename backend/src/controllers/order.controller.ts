import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import mongoose from 'mongoose';
import {
  CardBrandType,
  IOrderAddress,
  IOrderCustomer,
  IOrderPaymentDetails,
  Order,
  OrderDocument,
  PaymentMethodType,
} from '../models/Order.model';
import { CustomerAccountType } from '../models/Cart.model';
import { ApiResponse } from '../utils/ApiResponse';
import {
  findOrCreateCart,
  resolveCartIdentifiers,
  serializeCart,
} from './cart.controller';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_ACCOUNT_TYPES: CustomerAccountType[] = [
  'enthusiast',
  'mechanic_shop',
  'fleet',
];
const ALLOWED_PAYMENT_METHODS: PaymentMethodType[] = ['card', 'invoice', 'financing'];
const ALLOWED_CARD_BRANDS: CardBrandType[] = [
  'Visa',
  'Mastercard',
  'American Express',
  'Discover',
  'Card',
];

function cleanText(value: unknown, maxLength = 200): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

export function validateCustomer(raw: unknown): { data?: IOrderCustomer; error?: string } {
  if (!raw || typeof raw !== 'object') {
    return { error: 'Customer information is required.' };
  }
  const input = raw as Record<string, unknown>;

  const firstName = cleanText(input.firstName, 80);
  const lastName = cleanText(input.lastName, 80);
  const email = cleanText(input.email, 160).toLowerCase();
  const phone = cleanText(input.phone, 40);
  const alternatePhone = cleanText(input.alternatePhone, 40);
  const companyName = cleanText(input.companyName, 120);
  const orderNotes = cleanText(input.orderNotes, 1000);
  const accountType = ALLOWED_ACCOUNT_TYPES.includes(input.accountType as CustomerAccountType)
    ? (input.accountType as CustomerAccountType)
    : 'enthusiast';

  if (!firstName) return { error: 'Customer first name is required.' };
  if (!lastName) return { error: 'Customer last name is required.' };
  if (!email || !EMAIL_REGEX.test(email)) {
    return { error: 'Please provide a valid customer email address.' };
  }
  if (!phone || !isValidPhone(phone)) {
    return { error: 'Please provide a valid customer phone number.' };
  }
  if (alternatePhone && !isValidPhone(alternatePhone)) {
    return { error: 'Alternate phone number appears invalid.' };
  }

  return {
    data: {
      firstName,
      lastName,
      email,
      phone,
      alternatePhone: alternatePhone || undefined,
      companyName: companyName || undefined,
      accountType,
      orderNotes: orderNotes || undefined,
    },
  };
}

export function validateAddress(
  raw: unknown,
  label: 'Shipping' | 'Billing',
  fallbackContact?: { email?: string; phone?: string }
): { data?: IOrderAddress; error?: string } {
  if (!raw || typeof raw !== 'object') {
    return { error: `${label} address is required.` };
  }
  const input = raw as Record<string, unknown>;

  const firstName = cleanText(input.firstName, 80);
  const lastName = cleanText(input.lastName, 80);
  const companyName = cleanText(input.companyName, 120);
  const email = (cleanText(input.email, 160) || fallbackContact?.email || '').toLowerCase();
  const phone = cleanText(input.phone, 40) || fallbackContact?.phone || '';
  const addressLine1 = cleanText(input.addressLine1, 200);
  const addressLine2 = cleanText(input.addressLine2, 200);
  const city = cleanText(input.city, 100);
  const state = cleanText(input.state, 100);
  const postalCode = cleanText(input.postalCode, 30);
  const country = cleanText(input.country, 100);
  const deliveryInstructions = cleanText(input.deliveryInstructions, 500);

  if (!firstName) return { error: `${label} first name is required.` };
  if (!lastName) return { error: `${label} last name is required.` };
  if (!email || !EMAIL_REGEX.test(email)) {
    return { error: `${label} contact email address must be valid.` };
  }
  if (!phone || !isValidPhone(phone)) {
    return { error: `${label} contact phone number is required.` };
  }
  if (!addressLine1 || addressLine1.length < 3) {
    return { error: `${label} street address is required.` };
  }
  if (!city) return { error: `${label} city is required.` };
  if (!state) return { error: `${label} state / province is required.` };
  if (!postalCode || postalCode.length < 3) {
    return { error: `${label} postal / ZIP code is required.` };
  }
  if (!country) return { error: `${label} country is required.` };

  return {
    data: {
      firstName,
      lastName,
      companyName: companyName || undefined,
      email,
      phone,
      addressLine1,
      addressLine2: addressLine2 || undefined,
      city,
      state,
      postalCode,
      country,
      deliveryInstructions: deliveryInstructions || undefined,
    },
  };
}

function validatePaymentDetails(
  paymentMethod: PaymentMethodType,
  raw: unknown
): { data?: IOrderPaymentDetails; error?: string } {
  const input = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};

  if (paymentMethod === 'invoice') {
    const poNumber = cleanText(input.poNumber, 60);
    return {
      data: poNumber ? { poNumber } : undefined,
    };
  }

  if (paymentMethod === 'financing') {
    return { data: undefined };
  }

  // paymentMethod === 'card'
  const cardholderName = cleanText(input.cardholderName, 120);
  const cardLast4 = cleanText(input.cardLast4, 4);
  const expiryMonth = cleanText(input.expiryMonth, 2).padStart(2, '0');
  const expiryYearRaw = cleanText(input.expiryYear, 4);
  const expiryYear = expiryYearRaw.length === 2 ? `20${expiryYearRaw}` : expiryYearRaw;
  const cardBrand = ALLOWED_CARD_BRANDS.includes(input.cardBrand as CardBrandType)
    ? (input.cardBrand as CardBrandType)
    : 'Card';

  if (!cardholderName || cardholderName.length < 2) {
    return { error: 'Cardholder name is required for card payments.' };
  }
  if (!/^\d{4}$/.test(cardLast4)) {
    return { error: 'Valid card details (last 4 digits) are required.' };
  }

  const monthNum = Number(expiryMonth);
  const yearNum = Number(expiryYear);
  if (!Number.isInteger(monthNum) || monthNum < 1 || monthNum > 12) {
    return { error: 'Card expiration month must be between 01 and 12.' };
  }
  if (!Number.isInteger(yearNum) || yearNum < 2024 || yearNum > 2099) {
    return { error: 'Card expiration year is invalid.' };
  }

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  if (yearNum < currentYear || (yearNum === currentYear && monthNum < currentMonth)) {
    return { error: 'The provided card has expired. Please use a valid card.' };
  }

  return {
    data: {
      cardholderName,
      cardBrand,
      cardLast4,
      expiryMonth,
      expiryYear,
    },
  };
}

export async function generateUniqueOrderNumber(): Promise<string> {
  for (let attempt = 0; attempt < 6; attempt++) {
    const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    const candidate = `AUT-${suffix}`;
    const exists = await Order.exists({ orderNumber: candidate });
    if (!exists) return candidate;
  }
  return `AUT-${Date.now().toString(36).toUpperCase()}`;
}

export function serializeOrder(order: OrderDocument) {
  return {
    id: String(order._id),
    orderNumber: order.orderNumber,
    status: order.status,
    shippingType: order.shippingType,
    premiumLaborWarranty: order.premiumLaborWarranty,
    liftgateRequired: order.liftgateRequired,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus || 'pending',
    paymentDetails: order.paymentDetails
      ? {
          cardholderName: order.paymentDetails.cardholderName || '',
          cardBrand: order.paymentDetails.cardBrand || undefined,
          cardLast4: order.paymentDetails.cardLast4 || '',
          expiryMonth: order.paymentDetails.expiryMonth || '',
          expiryYear: order.paymentDetails.expiryYear || '',
          poNumber: order.paymentDetails.poNumber || '',
          paypalOrderId: order.paymentDetails.paypalOrderId || '',
          paypalCaptureId: order.paymentDetails.paypalCaptureId || '',
          paypalPayerId: order.paymentDetails.paypalPayerId || '',
          paypalPayerEmail: order.paymentDetails.paypalPayerEmail || '',
          paypalStatus: order.paymentDetails.paypalStatus || '',
          paidAt: order.paymentDetails.paidAt || undefined,
        }
      : null,
    customer: {
      firstName: order.customer.firstName,
      lastName: order.customer.lastName,
      email: order.customer.email,
      phone: order.customer.phone,
      alternatePhone: order.customer.alternatePhone || '',
      companyName: order.customer.companyName || '',
      accountType: order.customer.accountType,
      orderNotes: order.customer.orderNotes || '',
    },
    shippingAddress: {
      firstName: order.shippingAddress.firstName,
      lastName: order.shippingAddress.lastName,
      companyName: order.shippingAddress.companyName || '',
      email: order.shippingAddress.email,
      phone: order.shippingAddress.phone,
      addressLine1: order.shippingAddress.addressLine1,
      addressLine2: order.shippingAddress.addressLine2 || '',
      city: order.shippingAddress.city,
      state: order.shippingAddress.state,
      postalCode: order.shippingAddress.postalCode,
      country: order.shippingAddress.country,
      deliveryInstructions: order.shippingAddress.deliveryInstructions || '',
    },
    billingSameAsShipping: order.billingSameAsShipping,
    billingAddress: {
      firstName: order.billingAddress.firstName,
      lastName: order.billingAddress.lastName,
      companyName: order.billingAddress.companyName || '',
      email: order.billingAddress.email,
      phone: order.billingAddress.phone,
      addressLine1: order.billingAddress.addressLine1,
      addressLine2: order.billingAddress.addressLine2 || '',
      city: order.billingAddress.city,
      state: order.billingAddress.state,
      postalCode: order.billingAddress.postalCode,
      country: order.billingAddress.country,
    },
    items: order.items.map((item) => ({
      partId: item.partId,
      catalogId: item.catalogId || '',
      title: item.title || item.part,
      part: item.part,
      partType: item.partType || '',
      sku: item.sku,
      make: item.make || '',
      model: item.model || '',
      trim: item.trim || '',
      year: item.year,
      currency: item.currency || 'USD',
      availability: item.availability || 'in stock',
      productType: item.productType || 'Auto Parts & Accessories',
      condition: item.condition,
      category: item.category || 'Auto Part',
      description: item.description || '',
      image: item.image || '',
      price: Number(item.price),
      quantity: Number(item.quantity),
      vin: item.vin || '',
      warrantyPlan: item.warrantyPlan,
      warrantyPrice: Number(item.warrantyPrice),
      lineSubtotal: Number(item.lineSubtotal),
    })),
    summary: {
      totalQuantity: order.summary.totalQuantity,
      partsSubtotal: Number(order.summary.partsSubtotal),
      warrantyTotal: Number(order.summary.warrantyTotal),
      premiumLaborWarrantyCost: Number(order.summary.premiumLaborWarrantyCost || 0),
      liftgateCost: Number(order.summary.liftgateCost || 0),
      coreChargeTotal: Number(order.summary.coreChargeTotal),
      shippingCost: Number(order.summary.shippingCost),
      grandTotal: Number(order.summary.grandTotal),
    },
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

export const createOrder = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const {
      customer,
      shippingAddress,
      billingSameAsShipping = false,
      billingAddress,
      shippingType,
      premiumLaborWarranty,
      liftgateRequired,
      paymentMethod,
      paymentDetails,
    } = req.body ?? {};

    const cart = await findOrCreateCart(req);
    if (!cart.items || cart.items.length === 0) {
      ApiResponse.error(
        res,
        'Your cart is currently empty. Add at least one part before placing an order.',
        400
      );
      return;
    }

    if (shippingType === 'commercial' || shippingType === 'residential') {
      cart.shippingType = shippingType;
    }
    if (typeof premiumLaborWarranty !== 'boolean' || typeof liftgateRequired !== 'boolean') {
      ApiResponse.error(res, 'Please select both additional order options before placing your order.', 400);
      return;
    }
    cart.premiumLaborWarranty = premiumLaborWarranty;
    cart.liftgateRequired = liftgateRequired;

    const customerResult = validateCustomer(customer);
    if (customerResult.error || !customerResult.data) {
      ApiResponse.error(res, customerResult.error || 'Invalid customer information.', 400);
      return;
    }

    const shippingResult = validateAddress(shippingAddress, 'Shipping', {
      email: customerResult.data.email,
      phone: customerResult.data.phone,
    });
    if (shippingResult.error || !shippingResult.data) {
      ApiResponse.error(res, shippingResult.error || 'Invalid shipping address.', 400);
      return;
    }

    const useSameBilling = Boolean(billingSameAsShipping);
    let resolvedBilling: IOrderAddress;

    if (useSameBilling) {
      resolvedBilling = {
        firstName: shippingResult.data.firstName,
        lastName: shippingResult.data.lastName,
        companyName: shippingResult.data.companyName,
        email: shippingResult.data.email || customerResult.data.email,
        phone: shippingResult.data.phone || customerResult.data.phone,
        addressLine1: shippingResult.data.addressLine1,
        addressLine2: shippingResult.data.addressLine2,
        city: shippingResult.data.city,
        state: shippingResult.data.state,
        postalCode: shippingResult.data.postalCode,
        country: shippingResult.data.country,
      };
    } else {
      const billingResult = validateAddress(billingAddress, 'Billing', {
        email: customerResult.data.email,
        phone: customerResult.data.phone,
      });
      if (billingResult.error || !billingResult.data) {
        ApiResponse.error(res, billingResult.error || 'Invalid billing address.', 400);
        return;
      }
      resolvedBilling = billingResult.data;
    }

    if (paymentMethod === 'paypal') {
      ApiResponse.error(
        res,
        'PayPal orders must be completed via the verified PayPal capture endpoint.',
        400
      );
      return;
    }

    const validPaymentMethod: PaymentMethodType = ALLOWED_PAYMENT_METHODS.includes(paymentMethod)
      ? paymentMethod
      : 'card';

    const paymentResult = validatePaymentDetails(validPaymentMethod, paymentDetails);
    if (paymentResult.error) {
      ApiResponse.error(res, paymentResult.error, 400);
      return;
    }

    const serializedCartBeforeClear = serializeCart(cart);
    const { userId, sessionId } = resolveCartIdentifiers(req);
    const orderNumber = await generateUniqueOrderNumber();

    const order = await Order.create({
      orderNumber,
      userId: userId ? new mongoose.Types.ObjectId(userId) : cart.userId,
      sessionId: cart.sessionId || sessionId,
      status: 'confirmed',
      shippingType: cart.shippingType,
      premiumLaborWarranty: cart.premiumLaborWarranty === true,
      liftgateRequired: cart.liftgateRequired === true,
      paymentMethod: validPaymentMethod,
      paymentStatus: validPaymentMethod === 'card' ? 'paid' : 'pending',
      paymentDetails: paymentResult.data,
      customer: customerResult.data,
      shippingAddress: shippingResult.data,
      billingSameAsShipping: useSameBilling,
      billingAddress: resolvedBilling,
      items: serializedCartBeforeClear.items,
      summary: serializedCartBeforeClear.summary,
    });

    // Clear cart items and preserve latest customer details on the cart for future orders
    cart.items = [];
    cart.premiumLaborWarranty = undefined;
    cart.liftgateRequired = undefined;
    cart.customerInfo = {
      firstName: customerResult.data.firstName,
      lastName: customerResult.data.lastName,
      email: customerResult.data.email,
      phone: customerResult.data.phone,
      alternatePhone: customerResult.data.alternatePhone,
      companyName: customerResult.data.companyName,
      accountType: customerResult.data.accountType,
      orderNotes: '',
    };
    await cart.save();

    ApiResponse.success(
      res,
      {
        order: serializeOrder(order),
        cart: serializeCart(cart),
      },
      `Order ${order.orderNumber} placed successfully.`,
      201
    );
  } catch (error) {
    next(error);
  }
};

export const listOrders = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { userId, sessionId } = resolveCartIdentifiers(req);
    const filters: Record<string, unknown>[] = [{ sessionId }];
    if (userId) {
      filters.push({ userId: new mongoose.Types.ObjectId(userId) });
    }

    const orders = await Order.find({ $or: filters })
      .sort({ createdAt: -1 })
      .limit(20);

    ApiResponse.success(
      res,
      { orders: orders.map(serializeOrder) },
      'Orders retrieved successfully.'
    );
  } catch (error) {
    next(error);
  }
};

export const trackOrder = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const orderNumber = cleanText(req.query.orderNumber, 40).toUpperCase();
    const email = cleanText(req.query.email, 160).toLowerCase();

    if (!orderNumber || !email) {
      ApiResponse.error(
        res,
        'Both orderNumber and email are required to track an order.',
        400
      );
      return;
    }

    const order = await Order.findOne({
      orderNumber,
      'customer.email': email,
    });

    if (!order) {
      ApiResponse.error(
        res,
        'No order was found matching that order number and email address.',
        404
      );
      return;
    }

    ApiResponse.success(res, { order: serializeOrder(order) }, 'Order found.');
  } catch (error) {
    next(error);
  }
};

export const getOrderByNumber = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const orderNumber = cleanText(req.params.orderNumber, 40).toUpperCase();
    const email = cleanText(req.query.email, 160).toLowerCase();
    const { userId, sessionId } = resolveCartIdentifiers(req);

    if (!orderNumber) {
      ApiResponse.error(res, 'Order number is required.', 400);
      return;
    }

    const order = await Order.findOne({ orderNumber });
    if (!order) {
      ApiResponse.error(res, 'Order not found.', 404);
      return;
    }

    const matchesOwner =
      (userId && order.userId && String(order.userId) === userId) ||
      order.sessionId === sessionId ||
      (email && order.customer.email.toLowerCase() === email);

    if (!matchesOwner) {
      ApiResponse.error(
        res,
        'Please provide the customer email address to access this order.',
        403
      );
      return;
    }

    ApiResponse.success(res, { order: serializeOrder(order) }, 'Order retrieved successfully.');
  } catch (error) {
    next(error);
  }
};
