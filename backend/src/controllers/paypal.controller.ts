import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { IOrderAddress, Order } from '../models/Order.model';
import { ApiResponse } from '../utils/ApiResponse';
import { logger } from '../utils/logger';
import {
  findOrCreateCart,
  resolveCartIdentifiers,
  serializeCart,
} from './cart.controller';
import {
  generateUniqueOrderNumber,
  serializeOrder,
  validateAddress,
  validateCustomer,
} from './order.controller';
import {
  PayPalServiceError,
  paypalService,
} from '../services/paypal.service';

export const getPayPalConfig = (_req: Request, res: Response): void => {
  const config = paypalService.getPayPalPublicConfig();
  ApiResponse.success(res, config, 'PayPal configuration retrieved.');
};

export const createPayPalCheckoutOrder = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!paypalService.isPayPalConfigured()) {
      ApiResponse.error(
        res,
        'PayPal is not configured yet. Add PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET to backend/.env.',
        503
      );
      return;
    }

    const {
      customer,
      shippingAddress,
      billingSameAsShipping = false,
      billingAddress,
      shippingType,
    } = req.body ?? {};

    const cart = await findOrCreateCart(req);
    if (!cart.items || cart.items.length === 0) {
      ApiResponse.error(
        res,
        'Your cart is currently empty. Add at least one part before checking out with PayPal.',
        400
      );
      return;
    }

    if (shippingType === 'commercial' || shippingType === 'residential') {
      cart.shippingType = shippingType;
      await cart.save();
    }

    // Validate checkout details before opening PayPal so the buyer never pays with invalid order info
    const customerResult = validateCustomer(customer);
    if (customerResult.error || !customerResult.data) {
      ApiResponse.error(res, customerResult.error || 'Invalid customer details.', 400);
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

    if (!billingSameAsShipping) {
      const billingResult = validateAddress(billingAddress, 'Billing', {
        email: customerResult.data.email,
        phone: customerResult.data.phone,
      });
      if (billingResult.error || !billingResult.data) {
        ApiResponse.error(res, billingResult.error || 'Invalid billing address.', 400);
        return;
      }
    }

    const serializedCart = serializeCart(cart);
    const partsAndWarrantySubtotal = Number(
      (serializedCart.summary.partsSubtotal + serializedCart.summary.warrantyTotal).toFixed(2)
    );

    const paypalOrder = await paypalService.createPayPalOrder({
      referenceId: `CART-${serializedCart.id}`,
      partsAndWarrantySubtotal,
      shippingCost: serializedCart.summary.shippingCost,
      handlingCost: Number((
        serializedCart.summary.premiumLaborWarrantyCost + serializedCart.summary.liftgateCost
      ).toFixed(2)),
      grandTotal: serializedCart.summary.grandTotal,
      items: serializedCart.items.map((item) => ({
        name: item.part,
        sku: item.sku,
        quantity: item.quantity,
        unitPriceWithWarranty: Number((item.price + (item.warrantyPrice || 0)).toFixed(2)),
      })),
      shippingAddress: shippingResult.data,
    });

    ApiResponse.success(res, paypalOrder, 'PayPal order created successfully.', 201);
  } catch (error) {
    if (error instanceof PayPalServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
        issue: error.issue,
        debugId: error.debugId,
      });
      return;
    }
    next(error);
  }
};

export const capturePayPalCheckoutOrder = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!paypalService.isPayPalConfigured()) {
      ApiResponse.error(
        res,
        'PayPal is not configured yet. Add PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET to backend/.env.',
        503
      );
      return;
    }

    const {
      paypalOrderId,
      customer,
      shippingAddress,
      billingSameAsShipping = false,
      billingAddress,
      shippingType,
    } = req.body ?? {};

    if (!paypalOrderId || typeof paypalOrderId !== 'string' || !paypalOrderId.trim()) {
      ApiResponse.error(res, 'paypalOrderId is required to capture payment.', 400);
      return;
    }

    const cleanPayPalOrderId = paypalOrderId.trim();

    // Idempotency guard: if this PayPal order was already captured & saved, return the existing order
    const existingOrder = await Order.findOne({
      'paymentDetails.paypalOrderId': cleanPayPalOrderId,
    });
    if (existingOrder) {
      const cart = await findOrCreateCart(req);
      ApiResponse.success(
        res,
        {
          order: serializeOrder(existingOrder),
          cart: serializeCart(cart),
          alreadyCaptured: true,
        },
        `Order ${existingOrder.orderNumber} was already confirmed.`
      );
      return;
    }

    const cart = await findOrCreateCart(req);
    if (!cart.items || cart.items.length === 0) {
      ApiResponse.error(
        res,
        'Your cart is empty and no matching order was found for this PayPal transaction.',
        400
      );
      return;
    }

    if (shippingType === 'commercial' || shippingType === 'residential') {
      cart.shippingType = shippingType;
    }

    const customerResult = validateCustomer(customer);
    if (customerResult.error || !customerResult.data) {
      ApiResponse.error(res, customerResult.error || 'Invalid customer details.', 400);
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

    const serializedCartBeforeClear = serializeCart(cart);
    const expectedTotal = serializedCartBeforeClear.summary.grandTotal;

    // Capture the authorized PayPal order server-side
    const capture = await paypalService.capturePayPalOrder(cleanPayPalOrderId);

    const isCompleted =
      capture.orderStatus === 'COMPLETED' && capture.captureStatus === 'COMPLETED';

    if (!isCompleted) {
      res.status(402).json({
        success: false,
        message: `PayPal payment did not complete (status: ${capture.captureStatus || capture.orderStatus}). Please try again.`,
        paypalStatus: capture.captureStatus || capture.orderStatus,
      });
      return;
    }

    if (Math.abs(capture.capturedAmount - expectedTotal) > 0.02) {
      logger.error(
        `PayPal captured amount mismatch for ${cleanPayPalOrderId}: expected ${expectedTotal}, got ${capture.capturedAmount}`
      );
      ApiResponse.error(
        res,
        'Captured PayPal amount did not match your cart total. Please contact support with your PayPal receipt.',
        409
      );
      return;
    }

    const { userId, sessionId } = resolveCartIdentifiers(req);
    const orderNumber = await generateUniqueOrderNumber();

    const order = await Order.create({
      orderNumber,
      userId: userId ? new mongoose.Types.ObjectId(userId) : cart.userId,
      sessionId: cart.sessionId || sessionId,
      status: 'confirmed',
      shippingType: cart.shippingType,
      paymentMethod: 'paypal',
      paymentStatus: 'paid',
      paymentDetails: {
        paypalOrderId: capture.paypalOrderId,
        paypalCaptureId: capture.captureId,
        paypalPayerId: capture.payerId,
        paypalPayerEmail: capture.payerEmail,
        paypalStatus: capture.captureStatus,
        paidAt: new Date(),
      },
      customer: customerResult.data,
      shippingAddress: shippingResult.data,
      billingSameAsShipping: useSameBilling,
      billingAddress: resolvedBilling,
      items: serializedCartBeforeClear.items,
      summary: serializedCartBeforeClear.summary,
    });

    // Clear cart items and preserve latest customer details on the cart
    cart.items = [];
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
        capture: {
          paypalOrderId: capture.paypalOrderId,
          captureId: capture.captureId,
          status: capture.captureStatus,
          amount: capture.capturedAmount,
          currency: capture.capturedCurrency,
          payerEmail: capture.payerEmail || '',
        },
      },
      `Payment verified & Order ${order.orderNumber} confirmed!`,
      201
    );
  } catch (error) {
    if (error instanceof PayPalServiceError) {
      const recoverable = error.issue === 'INSTRUMENT_DECLINED';
      res.status(recoverable ? 422 : error.statusCode).json({
        success: false,
        message: recoverable
          ? 'Your payment method was declined by PayPal. Please choose a different funding source.'
          : error.message,
        issue: error.issue,
        recoverable,
        debugId: error.debugId,
      });
      return;
    }
    next(error);
  }
};

export const getPayPalOrderStatus = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const paypalOrderId = String(req.params.paypalOrderId || '').trim();
    if (!paypalOrderId) {
      ApiResponse.error(res, 'paypalOrderId is required.', 400);
      return;
    }

    const [paypalDetails, localOrder] = await Promise.all([
      paypalService.isPayPalConfigured()
        ? paypalService.getPayPalOrderDetails(paypalOrderId)
        : Promise.resolve(null),
      Order.findOne({ 'paymentDetails.paypalOrderId': paypalOrderId }),
    ]);

    ApiResponse.success(
      res,
      {
        paypalOrderId,
        paypalStatus: paypalDetails ? String(paypalDetails.status || 'UNKNOWN') : null,
        localOrder: localOrder ? serializeOrder(localOrder) : null,
      },
      'PayPal order status retrieved.'
    );
  } catch (error) {
    if (error instanceof PayPalServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
        issue: error.issue,
        debugId: error.debugId,
      });
      return;
    }
    next(error);
  }
};

export const handlePayPalWebhook = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const webhookEvent = (req.body ?? {}) as Record<string, unknown>;
    const verified = await paypalService.verifyPayPalWebhookSignature({
      transmissionId: req.header('paypal-transmission-id'),
      transmissionTime: req.header('paypal-transmission-time'),
      certUrl: req.header('paypal-cert-url'),
      authAlgo: req.header('paypal-auth-algo'),
      transmissionSig: req.header('paypal-transmission-sig'),
      webhookEvent,
    });

    if (!verified) {
      ApiResponse.error(res, 'Invalid PayPal webhook signature.', 400);
      return;
    }

    const eventType = String(webhookEvent.event_type || '');
    const resource = (webhookEvent.resource ?? {}) as Record<string, unknown>;
    const captureId = String(resource.id || '');
    const supplementary = resource.supplementary_data as
      | { related_ids?: { order_id?: string } }
      | undefined;
    const relatedOrderId = supplementary?.related_ids?.order_id || '';

    const queryFilters: Record<string, unknown>[] = [];
    if (captureId) queryFilters.push({ 'paymentDetails.paypalCaptureId': captureId });
    if (relatedOrderId) queryFilters.push({ 'paymentDetails.paypalOrderId': relatedOrderId });

    if (queryFilters.length > 0) {
      const order = await Order.findOne({ $or: queryFilters });
      if (order) {
        if (eventType === 'PAYMENT.CAPTURE.COMPLETED') {
          order.paymentStatus = 'paid';
          order.paymentDetails = {
            ...(order.paymentDetails || {}),
            paypalStatus: 'COMPLETED',
            paidAt: order.paymentDetails?.paidAt || new Date(),
          };
          await order.save();
        } else if (eventType === 'PAYMENT.CAPTURE.DENIED') {
          order.paymentStatus = 'failed';
          order.paymentDetails = {
            ...(order.paymentDetails || {}),
            paypalStatus: 'DECLINED',
          };
          await order.save();
        } else if (eventType === 'PAYMENT.CAPTURE.REFUNDED') {
          order.paymentStatus = 'refunded';
          order.status = 'cancelled';
          order.paymentDetails = {
            ...(order.paymentDetails || {}),
            paypalStatus: 'REFUNDED',
          };
          await order.save();
        }
      }
    }

    res.status(200).json({ received: true, eventType });
  } catch (error) {
    next(error);
  }
};
