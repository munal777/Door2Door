import { apiClient } from "./api.client";
import { API_CONFIG } from "./api.config";
import { ApiResponse } from "@/types/api";
import { EsewaPaymentInitResult } from "@/types/payment";

class PaymentService {
  async initEsewaPayment(
    orderNumber: string,
  ): Promise<ApiResponse<EsewaPaymentInitResult>> {
    const normalizedOrderNumber = orderNumber.trim();
    const endpoint = `${API_CONFIG.ENDPOINTS.ESEWA_PAYMENT_INIT}${encodeURIComponent(normalizedOrderNumber)}/`;
    return apiClient.post<EsewaPaymentInitResult>(endpoint);
  }
}

export const paymentService = new PaymentService();
