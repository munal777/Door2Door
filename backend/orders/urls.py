from django.urls import path
from .views import (
    ManualOrderCreateAPIView,
    ManualOrderListAPIView,
    ManualOrderDetailAPIView,
    UpdateOrderPaymentStatusAPIView,
    OrderStatsAPIView,
)

app_name = 'orders'

urlpatterns = [
    # Manual Order Management
    path('manual/', ManualOrderCreateAPIView.as_view(), name='manual-order-create'),
    path('manual/list/', ManualOrderListAPIView.as_view(), name='manual-order-list'),
    path('manual/<str:order_number>/', ManualOrderDetailAPIView.as_view(), name='manual-order-detail'),
    
    # Payment Management
    path('<str:order_number>/payment/', UpdateOrderPaymentStatusAPIView.as_view(), name='update-payment-status'),
    
    # Statistics
    path('stats/', OrderStatsAPIView.as_view(), name='order-stats'),
]
