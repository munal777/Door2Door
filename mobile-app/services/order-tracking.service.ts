import { apiClient } from "./api.client";
import { API_CONFIG } from "./api.config";
import { ApiResponse } from "@/types/api";
import { PublicOrderTrackingEvent } from "@/types/order-tracking";

class OrderTrackingService {
  async getPublicTracking(
    orderNumber: string,
  ): Promise<ApiResponse<PublicOrderTrackingEvent[]>> {
    const normalizedOrderNumber = orderNumber.trim();
    return apiClient.get<PublicOrderTrackingEvent[]>(
      `${API_CONFIG.ENDPOINTS.ORDER_PUBLIC_TRACK}${encodeURIComponent(normalizedOrderNumber)}/`,
    );
  }
}

export const orderTrackingService = new OrderTrackingService();
