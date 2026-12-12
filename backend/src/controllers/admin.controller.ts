import { Request, Response, NextFunction } from 'express';
import { Order, OrderStatus } from '../models/Order.model';
import { ApiResponse } from '../utils/ApiResponse';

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
