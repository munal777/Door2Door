import { api } from './api';
import { API_ENDPOINTS } from '../constants/apiEndpoints';
import type {
  DashboardOverviewStats,
  OrderTrendsResponse,
  TrendsQueryParams,
  TopRoutesResponse,
  RoutesQueryParams,
  DeliveryPerformanceResponse,
  DeliveryPerformanceQueryParams,
  TransportBucketStatsResponse,
  RevenueAnalyticsResponse,
  RevenueAnalyticsQueryParams,
  RecentActivityResponse,
  RecentActivityQueryParams,
} from '../types/dashboard';

interface ApiResponse<T> {
  StatusCode: number;
  IsSuccess: boolean;
  ErrorMessage: any;
  Result: T;
}

export const dashboardService = {
  /**
   * Get dashboard overview statistics
   * Includes order counts, revenue, delivery performance, etc.
   * GET /dashboard/stats/overview/
   */
  getOverviewStats: async (): Promise<DashboardOverviewStats> => {
    const response = await api.get<ApiResponse<DashboardOverviewStats>>(
      API_ENDPOINTS.DASHBOARD.OVERVIEW
    );

    if (!response.data.IsSuccess) {
      throw new Error(response.data.ErrorMessage || 'Failed to fetch overview stats');
    }
    return response.data.Result;
  },

  /**
   * Get order trends over time (daily, weekly, monthly)
   * GET /dashboard/stats/trends/
   * @param params - Query parameters (period, days)
   */
  getOrderTrends: async (params?: TrendsQueryParams): Promise<OrderTrendsResponse> => {
    const queryParams = new URLSearchParams();

    if (params?.period) queryParams.append('period', params.period);
    if (params?.days) queryParams.append('days', params.days.toString());

    const url = queryParams.toString()
      ? `${API_ENDPOINTS.DASHBOARD.TRENDS}?${queryParams.toString()}`
      : API_ENDPOINTS.DASHBOARD.TRENDS;

    const response = await api.get<ApiResponse<OrderTrendsResponse>>(url);

    if (!response.data.IsSuccess) {
      throw new Error(response.data.ErrorMessage || 'Failed to fetch order trends');
    }
    return response.data.Result;
  },

  /**
   * Get most popular shipping routes (sender city to receiver city)
   * GET /dashboard/stats/routes/
   * @param params - Query parameters (limit)
   */
  getTopRoutes: async (params?: RoutesQueryParams): Promise<TopRoutesResponse> => {
    const queryParams = new URLSearchParams();

    if (params?.limit) queryParams.append('limit', params.limit.toString());

    const url = queryParams.toString()
      ? `${API_ENDPOINTS.DASHBOARD.ROUTES}?${queryParams.toString()}`
      : API_ENDPOINTS.DASHBOARD.ROUTES;

    const response = await api.get<ApiResponse<TopRoutesResponse>>(url);

    if (!response.data.IsSuccess) {
      throw new Error(response.data.ErrorMessage || 'Failed to fetch top routes');
    }
    return response.data.Result;
  },

  /**
   * Get delivery performance metrics
   * GET /dashboard/stats/delivery-performance/
   * @param params - Query parameters (days)
   */
  getDeliveryPerformance: async (
    params?: DeliveryPerformanceQueryParams
  ): Promise<DeliveryPerformanceResponse> => {
    const queryParams = new URLSearchParams();

    if (params?.days) queryParams.append('days', params.days.toString());

    const url = queryParams.toString()
      ? `${API_ENDPOINTS.DASHBOARD.DELIVERY_PERFORMANCE}?${queryParams.toString()}`
      : API_ENDPOINTS.DASHBOARD.DELIVERY_PERFORMANCE;

    const response = await api.get<ApiResponse<DeliveryPerformanceResponse>>(url);

    if (!response.data.IsSuccess) {
      throw new Error(response.data.ErrorMessage || 'Failed to fetch delivery performance');
    }
    return response.data.Result;
  },

  /**
   * Get transport bucket statistics and shipping data
   * GET /dashboard/stats/transport-buckets/
   */
  getTransportBucketStats: async (): Promise<TransportBucketStatsResponse> => {
    const response = await api.get<ApiResponse<TransportBucketStatsResponse>>(
      API_ENDPOINTS.DASHBOARD.TRANSPORT_BUCKETS
    );

    if (!response.data.IsSuccess) {
      throw new Error(response.data.ErrorMessage || 'Failed to fetch transport bucket stats');
    }
    return response.data.Result;
  },

  /**
   * Get detailed revenue analytics by various dimensions
   * GET /dashboard/stats/revenue/
   * @param params - Query parameters (days)
   */
  getRevenueAnalytics: async (
    params?: RevenueAnalyticsQueryParams
  ): Promise<RevenueAnalyticsResponse> => {
    const queryParams = new URLSearchParams();

    if (params?.days) queryParams.append('days', params.days.toString());

    const url = queryParams.toString()
      ? `${API_ENDPOINTS.DASHBOARD.REVENUE}?${queryParams.toString()}`
      : API_ENDPOINTS.DASHBOARD.REVENUE;

    const response = await api.get<ApiResponse<RevenueAnalyticsResponse>>(url);

    if (!response.data.IsSuccess) {
      throw new Error(response.data.ErrorMessage || 'Failed to fetch revenue analytics');
    }
    return response.data.Result;
  },

  /**
   * Get recent order activities and updates
   * GET /dashboard/stats/recent-activity/
   * @param params - Query parameters (limit)
   */
  getRecentActivity: async (
    params?: RecentActivityQueryParams
  ): Promise<RecentActivityResponse> => {
    const queryParams = new URLSearchParams();

    if (params?.limit) queryParams.append('limit', params.limit.toString());

    const url = queryParams.toString()
      ? `${API_ENDPOINTS.DASHBOARD.RECENT_ACTIVITY}?${queryParams.toString()}`
      : API_ENDPOINTS.DASHBOARD.RECENT_ACTIVITY;

    const response = await api.get<ApiResponse<RecentActivityResponse>>(url);

    if (!response.data.IsSuccess) {
      throw new Error(response.data.ErrorMessage || 'Failed to fetch recent activity');
    }
    return response.data.Result;
  },
};
