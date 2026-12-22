import { Request, Response, NextFunction } from 'express';
import { Order, OrderStatus } from '../models/Order.model';
import { ApiResponse } from '../utils/ApiResponse';
import { serializeOrder } from './order.controller';

const ORDER_STATUSES = ['confirmed', 'processing', 'shipped', 'delivered', 'cancelled'] as const;
const DEFAULT_ORDER_PAGE_SIZE = 20;
const MAX_ORDER_PAGE_SIZE = 50;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function readSingleQuery(req: Request, key: string): string | null {
  const value = req.query[key];
  if (value === undefined) return '';
  return typeof value === 'string' ? value.trim() : null;
}

function parseDateFilter(value: string): Date | undefined | null {
  if (!value) return undefined;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null;
  return date;
}

export const getAdminOrders = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rawStatus = readSingleQuery(req, 'status');
    const rawSearch = readSingleQuery(req, 'search');
    const rawFrom = readSingleQuery(req, 'from');
    const rawTo = readSingleQuery(req, 'to');
    const rawPage = readSingleQuery(req, 'page');
    const rawLimit = readSingleQuery(req, 'limit');
    if ([rawStatus, rawSearch, rawFrom, rawTo, rawPage, rawLimit].some((value) => value === null)) {
      ApiResponse.error(res, 'Order filters must each be a single value.', 400);
      return;
    }

    const status = rawStatus as string;
    const search = rawSearch as string;
    const fromValue = rawFrom as string;
    const toValue = rawTo as string;
    if (status && !(ORDER_STATUSES as readonly string[]).includes(status)) {
      ApiResponse.error(res, 'Choose a valid order status.', 400);
      return;
    }
    if (search.length > 100) {
      ApiResponse.error(res, 'Order search must be 100 characters or fewer.', 400);
      return;
    }
    const fromDate = parseDateFilter(fromValue);
    const toDate = parseDateFilter(toValue);
    if (fromDate === null || toDate === null) {
      ApiResponse.error(res, 'Enter valid dates in YYYY-MM-DD format.', 400);
      return;
    }
    if (fromDate && toDate && fromDate.getTime() > toDate.getTime()) {
      ApiResponse.error(res, 'The start date must be on or before the end date.', 400);
      return;
    }

    const pageValue = rawPage as string;
    const limitValue = rawLimit as string;
    const page = pageValue ? Number(pageValue) : 1;
    const requestedLimit = limitValue ? Number(limitValue) : DEFAULT_ORDER_PAGE_SIZE;
    if (!Number.isSafeInteger(page) || page < 1 || page > 100_000) {
      ApiResponse.error(res, 'Page must be a positive whole number.', 400);
      return;
    }
    if (!Number.isSafeInteger(requestedLimit) || requestedLimit < 1 || requestedLimit > MAX_ORDER_PAGE_SIZE) {
      ApiResponse.error(res, `Page size must be between 1 and ${MAX_ORDER_PAGE_SIZE}.`, 400);
      return;
    }

    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;
    if (fromDate || toDate) {
      const createdAt: Record<string, Date> = {};
      if (fromDate) createdAt.$gte = fromDate;
      if (toDate) {
        const exclusiveEnd = new Date(toDate);
        exclusiveEnd.setUTCDate(exclusiveEnd.getUTCDate() + 1);
        createdAt.$lt = exclusiveEnd;
      }
      filter.createdAt = createdAt;
    }
    if (search) {
      const terms = search.split(/\s+/).filter(Boolean);
      filter.$and = terms.map((term) => {
        const pattern = new RegExp(escapeRegex(term), 'i');
        return {
          $or: [
            { orderNumber: pattern },
            { 'customer.firstName': pattern },
            { 'customer.lastName': pattern },
            { 'customer.email': pattern },
          ],
        };
      });
    }

    const [total, orders] = await Promise.all([
      Order.countDocuments(filter),
      Order.find(filter, {
        orderNumber: 1,
        status: 1,
        createdAt: 1,
        'customer.firstName': 1,
        'customer.lastName': 1,
        'customer.email': 1,
        'summary.grandTotal': 1,
      })
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * requestedLimit)
        .limit(requestedLimit)
        .lean(),
    ]);

    res.set('Cache-Control', 'private, no-store');
    ApiResponse.success(res, {
      orders: orders.map((order) => ({
        orderNumber: order.orderNumber,
        customerName: `${order.customer.firstName} ${order.customer.lastName}`.trim(),
        customerEmail: order.customer.email,
        status: order.status as OrderStatus,
        orderValue: order.summary.grandTotal,
        createdAt: order.createdAt,
      })),
      pagination: {
        page,
        pageSize: requestedLimit,
        total,
        totalPages: Math.ceil(total / requestedLimit),
        hasNextPage: page * requestedLimit < total,
      },
    }, 'Orders loaded.');
  } catch (error) {
    next(error);
  }
};

export const getAdminOrderDetails = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const orderNumber = typeof req.params.orderNumber === 'string'
      ? req.params.orderNumber.trim().toUpperCase()
      : '';
    if (!orderNumber || orderNumber.length > 40) {
      ApiResponse.error(res, 'A valid order number is required.', 400);
      return;
    }

    const order = await Order.findOne({ orderNumber });
    if (!order) {
      ApiResponse.error(res, 'Order not found.', 404);
      return;
    }

    res.set('Cache-Control', 'private, no-store');
    ApiResponse.success(res, { order: serializeOrder(order) }, 'Order details loaded.');
  } catch (error) {
    next(error);
  }
};

interface OrderOverviewMetrics {
  totalOrders: number;
  confirmedOrders: number;
  processingOrders: number;
  shippedOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  orderValueExcludingCancelled: number;
}

const EMPTY_METRICS: OrderOverviewMetrics = {
  totalOrders: 0,
  confirmedOrders: 0,
  processingOrders: 0,
  shippedOrders: 0,
  deliveredOrders: 0,
  cancelledOrders: 0,
  orderValueExcludingCancelled: 0,
};

const RECENT_ORDER_LIMIT = 8;

export const getAdminOverview = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const [aggregatedMetrics, recentOrders] = await Promise.all([
      Order.aggregate<OrderOverviewMetrics>([
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            confirmedOrders: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] } },
            processingOrders: { $sum: { $cond: [{ $eq: ['$status', 'processing'] }, 1, 0] } },
            shippedOrders: { $sum: { $cond: [{ $eq: ['$status', 'shipped'] }, 1, 0] } },
            deliveredOrders: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] } },
            cancelledOrders: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
            orderValueExcludingCancelled: {
              $sum: {
                $cond: [
                  { $ne: ['$status', 'cancelled'] },
                  { $ifNull: ['$summary.grandTotal', 0] },
                  0,
                ],
              },
            },
          },
        },
        { $project: { _id: 0 } },
      ]),
      Order.find({}, {
        orderNumber: 1,
        status: 1,
        createdAt: 1,
        'customer.firstName': 1,
        'customer.lastName': 1,
        'customer.email': 1,
        'summary.grandTotal': 1,
      })
        .sort({ createdAt: -1, _id: -1 })
        .limit(RECENT_ORDER_LIMIT)
        .lean(),
    ]);

    const metrics = aggregatedMetrics[0] ?? EMPTY_METRICS;
    const orders = recentOrders.map((order) => ({
      orderNumber: order.orderNumber,
      customerName: `${order.customer.firstName} ${order.customer.lastName}`.trim(),
      customerEmail: order.customer.email,
      status: order.status as OrderStatus,
      orderValue: order.summary.grandTotal,
      createdAt: order.createdAt,
    }));

    res.set('Cache-Control', 'private, no-store');
    ApiResponse.success(
      res,
      {
        metrics: {
          ...metrics,
          ordersNeedingProcessing: metrics.confirmedOrders + metrics.processingOrders,
        },
        recentOrders: orders,
      },
      'Admin overview loaded.'
    );
  } catch (error) {
    next(error);
  }
};
