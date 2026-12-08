import { apiFetcher } from '@/lib/api';
import {
  buildCartHeaders,
  getOrCreateCartSessionId,
  saveCartCache,
} from '@/services/cart.service';
import type {
  ApiResponse,
  CartData,
  CreateOrderPayload,
  OrderData,
} from '@/types';

export const orderService = {
  async createOrder(
    payload: CreateOrderPayload
  ): Promise<{ order: OrderData; cart: CartData }> {
    const sessionId = getOrCreateCartSessionId();
    const res = await apiFetcher<ApiResponse<{ order: OrderData; cart: CartData }>>(
      '/orders',
      {
        method: 'POST',
        headers: buildCartHeaders(),
        body: JSON.stringify({
          ...payload,
          sessionId,
        }),
      }
    );
    if (res.data?.cart) {
      saveCartCache(res.data.cart);
    }
    return res.data;
  },

  async listOrders(): Promise<OrderData[]> {
    const sessionId = getOrCreateCartSessionId();
    const res = await apiFetcher<ApiResponse<{ orders: OrderData[] }>>(
      `/orders?sessionId=${encodeURIComponent(sessionId)}`,
      {
        method: 'GET',
        headers: buildCartHeaders(),
      }
    );
    return res.data.orders;
  },

  async trackOrder(orderNumber: string, email: string): Promise<OrderData> {
    const params = new URLSearchParams({
      orderNumber: orderNumber.trim().toUpperCase(),
      email: email.trim().toLowerCase(),
    });
    const res = await apiFetcher<ApiResponse<{ order: OrderData }>>(
      `/orders/track?${params.toString()}`,
      {
        method: 'GET',
        headers: buildCartHeaders(),
      }
    );
    return res.data.order;
  },

  async getOrderByNumber(orderNumber: string, email?: string): Promise<OrderData> {
    const sessionId = getOrCreateCartSessionId();
    const params = new URLSearchParams({ sessionId });
    if (email) params.set('email', email.trim().toLowerCase());
    const res = await apiFetcher<ApiResponse<{ order: OrderData }>>(
      `/orders/${encodeURIComponent(orderNumber.trim().toUpperCase())}?${params.toString()}`,
      {
        method: 'GET',
        headers: buildCartHeaders(),
      }
    );
    return res.data.order;
  },
};
