import { apiFetcher } from '@/lib/api';
import {
  buildCartHeaders,
  getOrCreateCartSessionId,
  saveCartCache,
} from '@/services/cart.service';
import type {
  AddressDetails,
  ApiResponse,
  CustomerInfo,
  PayPalCaptureOrderResponse,
  PayPalConfig,
  PayPalCreateOrderResponse,
} from '@/types';

export interface PayPalCheckoutPayload {
  customer: CustomerInfo;
  shippingAddress: AddressDetails;
  billingSameAsShipping: boolean;
  billingAddress?: AddressDetails;
  shippingType: 'commercial' | 'residential';
}

export const paypalService = {
  async getConfig(): Promise<PayPalConfig> {
    const res = await apiFetcher<ApiResponse<PayPalConfig>>('/payments/paypal/config', {
      method: 'GET',
    });
    const envClientId = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID?.trim();
    if (!res.data.clientId && envClientId) {
      return {
        ...res.data,
        configured: true,
        clientId: envClientId,
      };
    }
    return res.data;
  },

  async createOrder(payload: PayPalCheckoutPayload): Promise<PayPalCreateOrderResponse> {
    const sessionId = getOrCreateCartSessionId();
    const res = await apiFetcher<ApiResponse<PayPalCreateOrderResponse>>(
      '/payments/paypal/create-order',
      {
        method: 'POST',
        headers: buildCartHeaders(),
        body: JSON.stringify({
          ...payload,
          sessionId,
        }),
      }
    );
    return res.data;
  },

  async captureOrder(
    paypalOrderId: string,
    payload: PayPalCheckoutPayload
  ): Promise<PayPalCaptureOrderResponse> {
    const sessionId = getOrCreateCartSessionId();
    const res = await apiFetcher<ApiResponse<PayPalCaptureOrderResponse>>(
      '/payments/paypal/capture-order',
      {
        method: 'POST',
        headers: buildCartHeaders(),
        body: JSON.stringify({
          paypalOrderId,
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
};
