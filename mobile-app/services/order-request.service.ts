import { apiClient } from "./api.client";
import { API_CONFIG } from "./api.config";
import { ApiResponse } from "@/types/api";
import {
  OrderRequestCreatePayload,
  OrderRequestCreateResult,
  OrderRequestListItem,
} from "@/types/order-request";

class OrderRequestService {
  async createOrderRequest(
    data: OrderRequestCreatePayload,
  ): Promise<ApiResponse<OrderRequestCreateResult>> {
    return apiClient.post<OrderRequestCreateResult>(
      API_CONFIG.ENDPOINTS.ORDER_REQUEST_CREATE,
      data,
    );
  }

  async getOrderRequestList(
    status?: "pending" | "accepted" | "rejected" | "expired",
  ): Promise<ApiResponse<OrderRequestListItem[]>> {
    const endpoint = status
      ? `${API_CONFIG.ENDPOINTS.ORDER_REQUEST_LIST}?status=${status}`
      : API_CONFIG.ENDPOINTS.ORDER_REQUEST_LIST;

    return apiClient.get<OrderRequestListItem[]>(endpoint);
  }
}

export const orderRequestService = new OrderRequestService();