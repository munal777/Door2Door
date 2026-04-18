import { apiClient } from './api.client';
import { ApiResponse } from '@/types/api';

export interface AppNotification {
  id: number;
  title: string;
  body: string;
  data: Record<string, any>;
  is_read: boolean;
  created_at: string;
}

export const notificationApiService = {
  /**
   * Fetch the user's notification inbox
   */
  async list(): Promise<ApiResponse<AppNotification[]>> {
    return apiClient.get<AppNotification[]>('/notifications/list/');
  },

  /**
   * Mark a single notification as read, or pass 'all'
   */
  async markAsRead(id: number | 'all'): Promise<ApiResponse<{ message: string }>> {
    return apiClient.post<{ message: string }>(`/notifications/${id}/read/`, {});
  },
};
