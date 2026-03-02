from django.urls import path
from .views import (
    # Manual Order Views
    ManualOrderCreateAPIView,
    ManualOrderListAPIView,
    ManualOrderDetailAPIView,
    UpdateOrderPaymentStatusAPIView,
    OrderStatsAPIView,
    # Bucket Management Views
    TransportBucketCreateAPIView,
    TransportBucketListAPIView,
    TransportBucketDetailAPIView,
    AddOrdersToBucketAPIView,
    UpdateBucketLocationAPIView,
    CloseBucketAPIView,
    # Order Management Views
    OrderListAPIView,
    # Public Tracking Views
    PublicOrderTrackingAPIView,
)

app_name = 'orders'

urlpatterns = [
    # ===== Manual Order Management =====
    path('manual/', ManualOrderCreateAPIView.as_view(), name='manual-order-create'),
    path('manual/list/', ManualOrderListAPIView.as_view(), name='manual-order-list'),
    path('manual/<str:order_number>/', ManualOrderDetailAPIView.as_view(), name='manual-order-detail'),
    
    # ===== Payment Management =====
    path('<str:order_number>/payment/', UpdateOrderPaymentStatusAPIView.as_view(), name='update-payment-status'),
    
    # ===== Statistics =====
    path('stats/', OrderStatsAPIView.as_view(), name='order-stats'),
    
    # ===== Transport Bucket Management =====
    path('buckets/', TransportBucketCreateAPIView.as_view(), name='bucket-create'),
    path('buckets/list/', TransportBucketListAPIView.as_view(), name='bucket-list'),
    path('buckets/<str:bucket_number>/', TransportBucketDetailAPIView.as_view(), name='bucket-detail'),
    path('buckets/<str:bucket_number>/add-orders/', AddOrdersToBucketAPIView.as_view(), name='bucket-add-orders'),
    path('buckets/<str:bucket_number>/update-location/', UpdateBucketLocationAPIView.as_view(), name='bucket-update-location'),
    path('buckets/<str:bucket_number>/close/', CloseBucketAPIView.as_view(), name='bucket-close'),
    
    # ===== Order List & Search =====
    path('list/', OrderListAPIView.as_view(), name='order-list'),
    
    # ===== Public Customer Tracking (No Authentication) =====
    path('track/<str:order_number>/', PublicOrderTrackingAPIView.as_view(), name='public-order-tracking'),
]
