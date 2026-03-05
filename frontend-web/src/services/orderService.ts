import { api } from './api';
import { API_ENDPOINTS } from '../constants/apiEndpoints';
import type { Order, CreateOrderData, OrderStats, OrderFilters, OrderTracking, PublicOrderTracking } from '../types/order';

interface ApiResponse<T> {
  StatusCode: number;
  IsSuccess: boolean;
  ErrorMessage: any;
  Result: T;
}

export const orderService = {
  /**
   * Create a new manual order
   */
  createOrder: async (orderData: CreateOrderData): Promise<Order> => {
    const response = await api.post<ApiResponse<Order>>(API_ENDPOINTS.ORDERS.MANUAL.CREATE, orderData);
    if (!response.data.IsSuccess) {
      throw new Error(response.data.ErrorMessage || 'Failed to create order');
    }
    return response.data.Result;
  },

  /**
   * Get list of manual orders with optional filters
   */
  getOrders: async (filters?: OrderFilters): Promise<Order[]> => {
    const params = new URLSearchParams();
    
    if (filters?.status) params.append('status', filters.status);
    if (filters?.payment_status) params.append('payment_status', filters.payment_status);
    if (filters?.search) params.append('search', filters.search);
    if (filters?.date_from) params.append('date_from', filters.date_from);
    if (filters?.date_to) params.append('date_to', filters.date_to);

    const response = await api.get<ApiResponse<Order[]>>(
      `${API_ENDPOINTS.ORDERS.MANUAL.LIST}?${params.toString()}`
    );
    
    if (!response.data.IsSuccess) {
      throw new Error(response.data.ErrorMessage || 'Failed to fetch orders');
    }
    return response.data.Result;
  },

  /**
   * Get order details by order number
   */
  getOrderDetail: async (orderNumber: string): Promise<Order & { tracking_history: OrderTracking[] }> => {
    const response = await api.get<ApiResponse<Order & { tracking_history: OrderTracking[] }>>(
      API_ENDPOINTS.ORDERS.MANUAL.DETAIL(orderNumber)
    );
    
    if (!response.data.IsSuccess) {
      throw new Error(response.data.ErrorMessage || 'Failed to fetch order details');
    }
    return response.data.Result;
  },

  /**
   * Update payment status of an order
   */
  updatePaymentStatus: async (
    orderNumber: string,
    paymentStatus: 'pending' | 'paid'
  ): Promise<Order> => {
    const response = await api.patch<ApiResponse<Order>>(
      API_ENDPOINTS.ORDERS.PAYMENT(orderNumber),
      { payment_status: paymentStatus }
    );
    
    if (!response.data.IsSuccess) {
      throw new Error(response.data.ErrorMessage || 'Failed to update payment status');
    }
    return response.data.Result;
  },

  /**
   * Get order statistics
   */
  getOrderStats: async (): Promise<OrderStats> => {
    const response = await api.get<ApiResponse<OrderStats>>(API_ENDPOINTS.ORDERS.STATS);
    
    if (!response.data.IsSuccess) {
      throw new Error(response.data.ErrorMessage || 'Failed to fetch order stats');
    }
    return response.data.Result;
  },

  /**
   * Track order publicly (no authentication required)
   */
  trackOrder: async (orderNumber: string): Promise<PublicOrderTracking[]> => {
    const response = await api.get<ApiResponse<PublicOrderTracking[]>>(
      API_ENDPOINTS.ORDERS.TRACKING.PUBLIC(orderNumber)
    );
    
    if (!response.data.IsSuccess) {
      throw new Error(response.data.ErrorMessage || 'Order not found');
    }
    return response.data.Result;
  },
};
