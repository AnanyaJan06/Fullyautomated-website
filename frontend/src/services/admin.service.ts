import { apiFetcher } from '@/lib/api';
import type { AdminOrderFilters, AdminOrdersResponse, AdminOverview, AdminPartPayload, ApiResponse, DatabasePart, OrderData } from '@/types';
import { authService } from './auth.service';

export const adminService = {
  getOverview(): Promise<ApiResponse<AdminOverview>> {
    const token = authService.getToken();
    return apiFetcher<ApiResponse<AdminOverview>>('/admin/dashboard/overview', {
      method: 'GET',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      cache: 'no-store',
    });
  },

  getOrders(filters: AdminOrderFilters = {}): Promise<ApiResponse<AdminOrdersResponse>> {
    const token = authService.getToken();
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== '') params.set(key, String(value));
    });
    const query = params.toString();
    return apiFetcher<ApiResponse<AdminOrdersResponse>>(`/admin/orders${query ? `?${query}` : ''}`, {
      method: 'GET',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      cache: 'no-store',
    });
  },

  getOrderDetails(orderNumber: string): Promise<ApiResponse<{ order: OrderData }>> {
    const token = authService.getToken();
    return apiFetcher<ApiResponse<{ order: OrderData }>>(
      `/admin/orders/${encodeURIComponent(orderNumber)}`,
      {
        method: 'GET',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        cache: 'no-store',
      }
    );
  },

  createPart(payload: AdminPartPayload): Promise<ApiResponse<{ part: DatabasePart }>> {
    const token = authService.getToken();
    return apiFetcher<ApiResponse<{ part: DatabasePart }>>('/admin/parts', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: JSON.stringify(payload),
    });
  },

  updatePart(id: string, payload: AdminPartPayload): Promise<ApiResponse<{ part: DatabasePart }>> {
    const token = authService.getToken();
    return apiFetcher<ApiResponse<{ part: DatabasePart }>>(`/admin/parts/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: JSON.stringify(payload),
    });
  },
};
