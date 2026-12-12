import { apiFetcher } from '@/lib/api';
import type { AdminOverview, ApiResponse } from '@/types';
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
};
