from rest_framework import generics, status, permissions
from rest_framework.views import APIView
from django.utils import timezone
from django.db.models import Q
import uuid
from datetime import datetime

from .models import Order, OrderTracking
from .serializers import (
    ManualOrderCreateSerializer,
    ManualOrderDetailSerializer,
    OrderTrackingSerializer,
)
from myproject.utils import api_response
from myproject.permissions import HasOrderManagementPermission


class ManualOrderCreateAPIView(generics.CreateAPIView):
    """
    Create manual order for walk-in customers at courier office
    
    Permissions: Courier Staff with order management permission
    """
    serializer_class = ManualOrderCreateSerializer
    permission_classes = [permissions.IsAuthenticated, HasOrderManagementPermission]
    
    def create(self, request, *args, **kwargs):
        
        serializer = self.get_serializer(data=request.data)
        
        if not serializer.is_valid():
            return api_response(
                is_success=False,
                error_message=serializer.errors,
                status_code=status.HTTP_400_BAD_REQUEST
            )
        
        # Generate order number before saving
        order = serializer.save()
        order.order_number = self.generate_order_number()
        order.confirmed_at = timezone.now()
        order.save()
        
        # Return detailed response
        detail_serializer = ManualOrderDetailSerializer(order)
        
        return api_response(
            data=detail_serializer.data,
            is_success=True,
            message="Manual order created successfully",
            status_code=status.HTTP_201_CREATED
        )
    
    @staticmethod
    def generate_order_number():
        """Generate unique order number: ORD-YYYYMMDD-XXXXXX"""
        today = datetime.now().strftime('%Y%m%d')
        unique_id = str(uuid.uuid4().hex[:6]).upper()
        return f"ORD-{today}-{unique_id}"


class ManualOrderListAPIView(generics.ListAPIView):
    """
    List all manual orders for the courier provider
    
    Permissions: Courier Staff with order management permission
    """
    serializer_class = ManualOrderDetailSerializer
    permission_classes = [permissions.IsAuthenticated, HasOrderManagementPermission]
    
    def get_queryset(self):
        user = self.request.user
        
        # Get courier provider
        if hasattr(user, 'courier_provider'):
            courier_provider = user.courier_provider
        elif hasattr(user, 'courier_staff'):
            courier_provider = user.courier_staff.courier_provider
        else:
            return Order.objects.none()
        
        # Base queryset - only manual orders for this courier
        queryset = Order.objects.filter(
            courier_provider=courier_provider,
            order_type=Order.OrderType.MANUAL
        ).select_related(
            'courier_provider',
            'created_by__user'
        )
        
        # Filter by status
        order_status = self.request.query_params.get('status')
        if order_status:
            queryset = queryset.filter(status=order_status)
        
        # Filter by payment status
        payment_status = self.request.query_params.get('payment_status')
        if payment_status:
            queryset = queryset.filter(payment_status=payment_status)
        
        # Search functionality
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(
                Q(order_number__icontains=search) |
                Q(sender_name__icontains=search) |
                Q(sender_phone__icontains=search) |
                Q(receiver_name__icontains=search) |
                Q(receiver_phone__icontains=search)
            )
        
        # Date range filter
        date_from = self.request.query_params.get('date_from')
        date_to = self.request.query_params.get('date_to')
        
        if date_from:
            queryset = queryset.filter(created_at__date__gte=date_from)
        if date_to:
            queryset = queryset.filter(created_at__date__lte=date_to)
        
        return queryset
    
    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        
        # Pagination
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        
        serializer = self.get_serializer(queryset, many=True)
        
        return api_response(
            data=serializer.data,
            is_success=True,
            status_code=status.HTTP_200_OK
        )


class ManualOrderDetailAPIView(generics.RetrieveAPIView):
    """
    Get detailed information about a specific manual order
    
    Permissions: Courier Staff with order management permission
    """
    serializer_class = ManualOrderDetailSerializer
    permission_classes = [permissions.IsAuthenticated, HasOrderManagementPermission]
    lookup_field = 'order_number'
    
    def get_queryset(self):
        user = self.request.user
        
        # Get courier provider
        if hasattr(user, 'courier_provider'):
            courier_provider = user.courier_provider
        elif hasattr(user, 'courier_staff'):
            courier_provider = user.courier_staff.courier_provider
        else:
            return Order.objects.none()
        
        return Order.objects.filter(
            courier_provider=courier_provider,
            order_type=Order.OrderType.MANUAL
        ).select_related(
            'courier_provider',
            'created_by__user'
        )
    
    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance)
        
        # Include tracking history
        tracking_history = OrderTracking.objects.filter(
            order=instance
        ).order_by('-created_at')
        tracking_serializer = OrderTrackingSerializer(tracking_history, many=True)
        
        response_data = serializer.data
        response_data['tracking_history'] = tracking_serializer.data
        
        return api_response(
            data=response_data,
            is_success=True,
            status_code=status.HTTP_200_OK
        )


class UpdateOrderPaymentStatusAPIView(APIView):
    """
    Update payment status of an order
    
    Permissions: Courier Staff with order management permission
    """
    permission_classes = [permissions.IsAuthenticated, HasOrderManagementPermission]
    
    def patch(self, request, order_number):
        # Get courier provider
        user = request.user
        if hasattr(user, 'courier_provider'):
            courier_provider = user.courier_provider
        elif hasattr(user, 'courier_staff'):
            courier_provider = user.courier_staff.courier_provider
        else:
            return api_response(
                is_success=False,
                error_message="Unauthorized access",
                status_code=status.HTTP_403_FORBIDDEN
            )
        
        # Get order
        try:
            order = Order.objects.get(
                order_number=order_number,
                courier_provider=courier_provider
            )
        except Order.DoesNotExist:
            return api_response(
                is_success=False,
                error_message="Order not found",
                status_code=status.HTTP_404_NOT_FOUND
            )
        
        # Update payment status
        payment_status = request.data.get('payment_status')
        
        if payment_status not in [status[0] for status in Order.PaymentStatus.choices]:
            return api_response(
                is_success=False,
                error_message=f"Invalid payment status. Must be one of: {', '.join([s[0] for s in Order.PaymentStatus.choices])}",
                status_code=status.HTTP_400_BAD_REQUEST
            )
        
        order.payment_status = payment_status
        order.save()
        
        # Add tracking entry
        OrderTracking.objects.create(
            order=order,
            status=order.status,
            description=f"Payment status updated to {order.get_payment_status_display()}",
            updated_by=user.courier_staff if hasattr(user, 'courier_staff') else None,
        )
        
        serializer = ManualOrderDetailSerializer(order)
        
        return api_response(
            data=serializer.data,
            is_success=True,
            message="Payment status updated successfully",
            status_code=status.HTTP_200_OK
        )


class OrderStatsAPIView(APIView):
    """
    Get order statistics for courier dashboard
    
    Permissions: Courier Staff with order management permission
    """
    permission_classes = [permissions.IsAuthenticated, HasOrderManagementPermission]
    
    def get(self, request):
        user = request.user
        
        # Get courier provider
        if hasattr(user, 'courier_provider'):
            courier_provider = user.courier_provider
        elif hasattr(user, 'courier_staff'):
            courier_provider = user.courier_staff.courier_provider
        else:
            return api_response(
                is_success=False,
                error_message="Unauthorized access",
                status_code=status.HTTP_403_FORBIDDEN
            )
        
        # Get manual orders stats
        manual_orders = Order.objects.filter(
            courier_provider=courier_provider,
            order_type=Order.OrderType.MANUAL
        )
        
        stats = {
            'total_manual_orders': manual_orders.count(),
            'by_status': {
                'confirmed': manual_orders.filter(status=Order.OrderStatus.CONFIRMED).count(),
                'picked_up': manual_orders.filter(status=Order.OrderStatus.PICKED_UP).count(),
                'in_transit': manual_orders.filter(status=Order.OrderStatus.IN_TRANSIT).count(),
                'out_for_delivery': manual_orders.filter(status=Order.OrderStatus.OUT_FOR_DELIVERY).count(),
                'delivered': manual_orders.filter(status=Order.OrderStatus.DELIVERED).count(),
                'cancelled': manual_orders.filter(status=Order.OrderStatus.CANCELLED).count(),
            },
            'by_payment_status': {
                'pending': manual_orders.filter(payment_status=Order.PaymentStatus.PENDING).count(),
                'paid': manual_orders.filter(payment_status=Order.PaymentStatus.PAID).count(),
            },
            'by_service_type': {
                'standard': manual_orders.filter(service_type=Order.ServiceType.STANDARD).count(),
                'express': manual_orders.filter(service_type=Order.ServiceType.EXPRESS).count(),
            },
        }
        
        return api_response(
            data=stats,
            is_success=True,
            status_code=status.HTTP_200_OK
        )

