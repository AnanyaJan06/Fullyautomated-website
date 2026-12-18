import { apiFetcher } from '@/lib/api';
import type { AdminOverview, AdminPartPayload, ApiResponse, DatabasePart } from '@/types';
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
