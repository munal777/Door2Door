// Dashboard Analytics Types
// Matches backend serializers from dashboard app

/**
 * Order status breakdown
 */
export interface OrderStatusBreakdown {
  pending: number;
  confirmed: number;
  pickup_assigned: number;
  picked_up: number;
  in_transit: number;
  out_for_delivery: number;
  delivered: number;
  cancelled: number;
  returned: number;
}

/**
 * Service type breakdown
 */
export interface ServiceBreakdown {
  standard: number;
  express: number;
}

/**
 * Package type breakdown
 */
export interface PackageBreakdown {
  document: number;
  package: number;
}

/**
 * Order type breakdown
 */
export interface OrderTypeBreakdown {
  manual: number;
  online: number;
}

/**
 * Payment statistics
 */
export interface PaymentStats {
  total_paid: number;
  total_pending: number;
  cod_orders: number;
  esewa_orders: number;
}

/**
 * Delivery statistics
 */
export interface DeliveryStats {
  total_delivered: number;
  delivery_rate: number;
}

/**
 * Transport statistics
 */
export interface TransportStats {
  active_buckets: number;
}

/**
 * Order statistics section
 */
export interface OrdersStats {
  total: number;
  today: number;
  this_week: number;
  this_month: number;
  status_breakdown: OrderStatusBreakdown;
  service_breakdown: ServiceBreakdown;
  package_breakdown: PackageBreakdown;
  order_type_breakdown: OrderTypeBreakdown;
}

/**
 * Revenue statistics section
 */
export interface RevenueStats {
  total: number;
  today: number;
  this_week: number;
  this_month: number;
}

/**
 * Main dashboard overview stats response
 * GET /dashboard/stats/overview/
 */
export interface DashboardOverviewStats {
  orders: OrdersStats;
  revenue: RevenueStats;
  payment: PaymentStats;
  delivery: DeliveryStats;
  transport: TransportStats;
}

/**
 * Single trend data point
 */
export interface TrendDataPoint {
  period: string; // Date string (YYYY-MM-DD)
  orders: number;
  revenue: number;
  delivered: number;
}

/**
 * Order trends response
 * GET /dashboard/stats/trends/
 */
export interface OrderTrendsResponse {
  period: 'daily' | 'weekly' | 'monthly';
  days: number;
  trends: TrendDataPoint[];
}

/**
 * Query parameters for trends endpoint
 */
export interface TrendsQueryParams {
  period?: 'daily' | 'weekly' | 'monthly';
  days?: number;
}

/**
 * Popular route data
 */
export interface RouteData {
  from_city: string;
  to_city: string;
  order_count: number;
  total_revenue: number;
}

/**
 * Top routes response
 * GET /dashboard/stats/routes/
 */
export interface TopRoutesResponse {
  routes: RouteData[];
  total_routes: number;
}

/**
 * Query parameters for routes endpoint
 */
export interface RoutesQueryParams {
  limit?: number;
}

/**
 * Status distribution item
 */
export interface StatusDistribution {
  status: string;
  count: number;
}

/**
 * Delivery performance metrics
 */
export interface DeliveryPerformanceMetrics {
  total_delivered: number;
  on_time_deliveries: number;
  late_deliveries: number;
  on_time_percentage: number;
}

/**
 * Active orders data
 */
export interface ActiveOrdersData {
  total: number;
  by_status: StatusDistribution[];
}

/**
 * Delivery performance response
 * GET /dashboard/stats/delivery-performance/
 */
export interface DeliveryPerformanceResponse {
  delivery_performance: DeliveryPerformanceMetrics;
  active_orders: ActiveOrdersData;
}

/**
 * Query parameters for delivery performance endpoint
 */
export interface DeliveryPerformanceQueryParams {
  days?: number;
}

/**
 * Active bucket detail
 */
export interface ActiveBucketDetail {
  bucket_number: string;
  origin_city: string;
  order_count: number;
  created_at: string;
}

/**
 * Transport bucket stats response
 * GET /dashboard/stats/transport-buckets/
 */
export interface TransportBucketStatsResponse {
  total_buckets: number;
  active_buckets: number;
  closed_buckets: number;
  active_bucket_details: ActiveBucketDetail[];
  orders_in_transit: number;
}

/**
 * Revenue by dimension item
 */
export interface RevenueByDimension {
  revenue: number;
  orders: number;
}

/**
 * Revenue by service type
 */
export interface RevenueByServiceType extends RevenueByDimension {
  service_type: string;
}

/**
 * Revenue by package type
 */
export interface RevenueByPackageType extends RevenueByDimension {
  package_type: string;
}

/**
 * Revenue by payment method
 */
export interface RevenueByPaymentMethod extends RevenueByDimension {
  payment_method: string;
}

/**
 * Revenue by order type
 */
export interface RevenueByOrderType extends RevenueByDimension {
  order_type: string;
}

/**
 * City revenue data
 */
export interface CityRevenueData {
  city: string;
  revenue: number;
  orders: number;
}

/**
 * Revenue analytics response
 * GET /dashboard/stats/revenue/
 */
export interface RevenueAnalyticsResponse {
  by_service_type: RevenueByServiceType[];
  by_package_type: RevenueByPackageType[];
  by_payment_method: RevenueByPaymentMethod[];
  by_order_type: RevenueByOrderType[];
  top_sender_cities: CityRevenueData[];
  top_receiver_cities: CityRevenueData[];
}

/**
 * Query parameters for revenue analytics endpoint
 */
export interface RevenueAnalyticsQueryParams {
  days?: number;
}

/**
 * Recent order data
 */
export interface RecentOrderData {
  order_number: string;
  status: string;
  sender_city: string;
  receiver_city: string;
  total_price: number;
  created_at: string;
}

/**
 * Recent tracking update data
 */
export interface RecentTrackingData {
  order_number: string;
  status: string;
  location_city: string;
  remarks: string;
  created_at: string;
}

/**
 * Recent activity response
 * GET /dashboard/stats/recent-activity/
 */
export interface RecentActivityResponse {
  recent_orders: RecentOrderData[];
  recent_tracking_updates: RecentTrackingData[];
}

/**
 * Query parameters for recent activity endpoint
 */
export interface RecentActivityQueryParams {
  limit?: number;
}
