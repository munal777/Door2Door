from django.urls import path
from .views import (
    DashboardOverviewStatsAPIView,
    OrderTrendsAPIView,
    TopRoutesAPIView,
    DeliveryPerformanceAPIView,
    TransportBucketStatsAPIView,
    RevenueAnalyticsAPIView,
    RecentActivityAPIView,
)

urlpatterns = [
    # Dashboard Overview Stats - Main dashboard endpoint
    path('stats/overview/', DashboardOverviewStatsAPIView.as_view(), name='dashboard-overview-stats'),
    
    # Order Trends - Time-based analysis
    path('stats/trends/', OrderTrendsAPIView.as_view(), name='dashboard-order-trends'),
    
    # Top Routes - Popular shipping routes
    path('stats/routes/', TopRoutesAPIView.as_view(), name='dashboard-top-routes'),
    
    # Delivery Performance - KPIs and metrics
    path('stats/delivery-performance/', DeliveryPerformanceAPIView.as_view(), name='dashboard-delivery-performance'),
    
    # Transport Bucket Stats - Shipping data
    path('stats/transport-buckets/', TransportBucketStatsAPIView.as_view(), name='dashboard-transport-buckets'),
    
    # Revenue Analytics - Detailed revenue breakdown
    path('stats/revenue/', RevenueAnalyticsAPIView.as_view(), name='dashboard-revenue-analytics'),
    
    # Recent Activity - Latest orders and tracking updates
    path('stats/recent-activity/', RecentActivityAPIView.as_view(), name='dashboard-recent-activity'),
]