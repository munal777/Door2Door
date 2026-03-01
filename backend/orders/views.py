from rest_framework import generics, status, permissions
from rest_framework.views import APIView
from django.utils import timezone
from django.db.models import Q
from django.shortcuts import get_object_or_404
import uuid
from datetime import datetime

from .models import (
    Order, 
    OrderTracking, 
    TransportBucket, 
    BucketOrder, 
    BucketStop,
    BucketTracking
)
from .serializers import (
    ManualOrderCreateSerializer,
    ManualOrderDetailSerializer,
    OrderTrackingSerializer,
    TransportBucketCreateSerializer,
    TransportBucketDetailSerializer,
    AddOrderToBucketSerializer,
    BucketScanSerializer,
    BucketTrackingSerializer,
    PublicOrderDetailSerializer,
    OrderListSerializer,
)
from .services import BucketScanService
from myproject.utils import api_response
from myproject.permissions import HasOrderManagementPermission


class ManualOrderCreateAPIView(generics.CreateAPIView):
    """
    Create manual order for walk-in customers at courier office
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
            result=detail_serializer.data,
            is_success=True,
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
        courier_provider = self.request.courier
        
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
        serializer = self.get_serializer(queryset, many=True)
        
        return api_response(
            result=serializer.data,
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
        courier_provider = self.request.courier
        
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
            result=response_data,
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
        courier_provider = request.courier
        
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
            updated_by=request.user.courier_staff if hasattr(request.user, 'courier_staff') else None,
        )
        
        serializer = ManualOrderDetailSerializer(order)
        
        return api_response(
            result=serializer.data,
            is_success=True,
            status_code=status.HTTP_200_OK
        )


class OrderStatsAPIView(APIView):
    """
    Get order statistics for courier dashboard
    
    Permissions: Courier Staff with order management permission
    """
    permission_classes = [permissions.IsAuthenticated, HasOrderManagementPermission]
    
    def get(self, request):
        courier_provider = request.courier
        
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
            result=stats,
            is_success=True,
            status_code=status.HTTP_200_OK
        )


# ===== BUCKET MANAGEMENT VIEWS =====

class TransportBucketCreateAPIView(generics.CreateAPIView):
    """
    Create a new transport bucket for grouping orders
    
    Permissions: Courier Staff with order management permission
    """
    serializer_class = TransportBucketCreateSerializer
    permission_classes = [permissions.IsAuthenticated, HasOrderManagementPermission]
    
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        
        if not serializer.is_valid():
            return api_response(
                is_success=False,
                error_message=serializer.errors,
                status_code=status.HTTP_400_BAD_REQUEST
            )
        
        bucket = serializer.save()
        
        # Return detailed bucket info
        detail_serializer = TransportBucketDetailSerializer(bucket)
        
        return api_response(
            result=detail_serializer.data,
            is_success=True,
            message="Transport bucket created successfully",
            status_code=status.HTTP_201_CREATED
        )


class TransportBucketListAPIView(generics.ListAPIView):
    """
    List all transport buckets for courier provider
    
    Permissions: Courier Staff with order management permission
    """
    serializer_class = TransportBucketDetailSerializer
    permission_classes = [permissions.IsAuthenticated, HasOrderManagementPermission]
    
    def get_queryset(self):
        courier_provider = self.request.courier
        
        queryset = TransportBucket.objects.filter(
            courier_provider=courier_provider
        ).prefetch_related(
            'stops',
            'bucket_orders__order'
        ).select_related('created_by')
        
        # Filter by origin city
        origin_city = self.request.query_params.get('origin_city')
        if origin_city:
            queryset = queryset.filter(origin_city__icontains=origin_city)
        
        # Filter closed vs active
        is_closed = self.request.query_params.get('is_closed')
        if is_closed == 'true':
            queryset = queryset.exclude(closed_at__isnull=True)
        elif is_closed == 'false':
            queryset = queryset.filter(closed_at__isnull=True)
        
        return queryset
    
    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        
        return api_response(
            result=serializer.data,
            is_success=True,
            status_code=status.HTTP_200_OK
        )


class TransportBucketDetailAPIView(generics.RetrieveAPIView):
    """
    Get detailed information about a specific bucket
    
    Permissions: Courier Staff with order management permission
    """
    serializer_class = TransportBucketDetailSerializer
    permission_classes = [permissions.IsAuthenticated, HasOrderManagementPermission]
    lookup_field = 'bucket_number'
    
    def get_queryset(self):
        courier_provider = self.request.courier
        
        return TransportBucket.objects.filter(
            courier_provider=courier_provider
        ).prefetch_related(
            'stops',
            'bucket_orders__order',
            'tracking_history'
        ).select_related('created_by')
    
    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance)
        
        # Include tracking history
        tracking_history = instance.tracking_history.all()
        tracking_serializer = BucketTrackingSerializer(tracking_history, many=True)
        
        response_data = serializer.data
        response_data['tracking_history'] = tracking_serializer.data
        
        # Include route progress
        route_progress = BucketScanService.get_bucket_route_progress(instance)
        response_data['route_progress'] = route_progress
        
        return api_response(
            result=response_data,
            is_success=True,
            status_code=status.HTTP_200_OK
        )


class AddOrdersToBucketAPIView(APIView):
    """
    Add multiple orders to a bucket
    
    Permissions: Courier Staff with order management permission
    """
    permission_classes = [permissions.IsAuthenticated, HasOrderManagementPermission]
    
    def post(self, request, bucket_number):
        courier_provider = request.courier
        
        # Get bucket
        bucket = get_object_or_404(
            TransportBucket,
            bucket_number=bucket_number,
            courier_provider=courier_provider
        )
        
        # Check bucket is not closed
        if bucket.closed_at:
            return api_response(
                is_success=False,
                error_message="Cannot add orders to a closed bucket",
                status_code=status.HTTP_400_BAD_REQUEST
            )
        
        # Validate order numbers
        serializer = AddOrderToBucketSerializer(data=request.data, context={'request': request})
        
        if not serializer.is_valid():
            return api_response(
                is_success=False,
                error_message=serializer.errors,
                status_code=status.HTTP_400_BAD_REQUEST
            )
        
        order_numbers = serializer.validated_data['order_numbers']
        
        # Get orders
        orders = Order.objects.filter(
            order_number__in=order_numbers,
            courier_provider=courier_provider
        )
        
        # Add orders to bucket
        added_count = 0
        already_in_bucket = []
        
        for order in orders:
            # Check if order is already in any bucket
            if order.bucket_links.exists():
                already_in_bucket.append(order.order_number)
                continue
            
            BucketOrder.objects.create(
                bucket=bucket,
                order=order,
                added_by=request.user
            )
            
            # Update order status to AT_ORIGIN_HUB
            order.status = Order.OrderStatus.AT_ORIGIN_HUB
            order.save(update_fields=['status'])
            
            # Create tracking entry
            OrderTracking.objects.create(
                order=order,
                status=Order.OrderStatus.AT_ORIGIN_HUB,
                location_city=bucket.origin_city,
                remarks=f"Added to bucket {bucket.bucket_number}",
                updated_by=request.user
            )
            
            added_count += 1
        
        message = f"Added {added_count} orders to bucket"
        if already_in_bucket:
            message += f". {len(already_in_bucket)} orders were already in buckets: {', '.join(already_in_bucket)}"
        
        # Return updated bucket details
        detail_serializer = TransportBucketDetailSerializer(bucket)
        
        return api_response(
            result=detail_serializer.data,
            is_success=True,
            message=message,
            status_code=status.HTTP_200_OK
        )


class ScanBucketAPIView(APIView):
    """
    Scan bucket QR code to update location and all orders inside
    
    Permissions: Courier Staff with order management permission
    """
    permission_classes = [permissions.IsAuthenticated, HasOrderManagementPermission]
    
    def post(self, request, bucket_number):
        courier_provider = request.courier
        
        # Get bucket
        bucket = get_object_or_404(
            TransportBucket,
            bucket_number=bucket_number,
            courier_provider=courier_provider
        )
        
        # Validate scan data
        serializer = BucketScanSerializer(data=request.data, context={'bucket': bucket})
        
        if not serializer.is_valid():
            return api_response(
                is_success=False,
                error_message=serializer.errors,
                status_code=status.HTTP_400_BAD_REQUEST
            )
        
        action = serializer.validated_data['action']
        location_city = serializer.validated_data['location_city']
        bucket_stop_id = serializer.validated_data.get('bucket_stop_id')
        notes = serializer.validated_data.get('notes', '')
        
        # Get bucket stop if provided
        bucket_stop = None
        if bucket_stop_id:
            bucket_stop = BucketStop.objects.get(id=bucket_stop_id)
        
        # Process scan using service
        result = BucketScanService.process_bucket_scan(
            bucket=bucket,
            action=action,
            location_city=location_city,
            scanned_by=request.user,
            bucket_stop=bucket_stop,
            notes=notes
        )
        
        return api_response(
            result=result,
            is_success=True,
            message=f"Bucket scanned: {action} at {location_city}. {result['orders_updated']} orders updated.",
            status_code=status.HTTP_200_OK
        )


class CloseBucketAPIView(APIView):
    """
    Close a bucket when all deliveries are complete
    
    Permissions: Courier Staff with order management permission
    """
    permission_classes = [permissions.IsAuthenticated, HasOrderManagementPermission]
    
    def post(self, request, bucket_number):
        courier_provider = request.courier
        
        # Get bucket
        bucket = get_object_or_404(
            TransportBucket,
            bucket_number=bucket_number,
            courier_provider=courier_provider
        )
        
        # Check if already closed
        if bucket.closed_at:
            return api_response(
                is_success=False,
                error_message="Bucket is already closed",
                status_code=status.HTTP_400_BAD_REQUEST
            )
        
        # Close bucket
        bucket.closed_at = timezone.now()
        bucket.save(update_fields=['closed_at'])
        
        detail_serializer = TransportBucketDetailSerializer(bucket)
        
        return api_response(
            result=detail_serializer.data,
            is_success=True,
            message="Bucket closed successfully",
            status_code=status.HTTP_200_OK
        )


# ===== COURIER ORDER MANAGEMENT VIEWS =====

class OrderListAPIView(generics.ListAPIView):
    """
    List all orders for courier provider with filtering
    
    Permissions: Courier Staff with order management permission
    """
    serializer_class = OrderListSerializer
    permission_classes = [permissions.IsAuthenticated, HasOrderManagementPermission]
    
    def get_queryset(self):
        courier_provider = self.request.courier
        
        queryset = Order.objects.filter(
            courier_provider=courier_provider
        ).select_related('courier_provider')
        
        # Filter by status
        order_status = self.request.query_params.get('status')
        if order_status:
            queryset = queryset.filter(status=order_status)
        
        # Filter by order type
        order_type = self.request.query_params.get('order_type')
        if order_type:
            queryset = queryset.filter(order_type=order_type)
        
        # Filter by city
        city = self.request.query_params.get('city')
        if city:
            queryset = queryset.filter(
                Q(sender_city__icontains=city) | Q(receiver_city__icontains=city)
            )
        
        # Search
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(
                Q(order_number__icontains=search) |
                Q(sender_name__icontains=search) |
                Q(receiver_name__icontains=search) |
                Q(sender_phone__icontains=search) |
                Q(receiver_phone__icontains=search)
            )
        
        return queryset.order_by('-created_at')
    
    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        
        # Pagination
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        
        serializer = self.get_serializer(queryset, many=True)
        
        return api_response(
            result=serializer.data,
            is_success=True,
            status_code=status.HTTP_200_OK
        )


# ===== PUBLIC CUSTOMER TRACKING VIEWS =====

class PublicOrderTrackingAPIView(APIView):
    """
    Public API for customers to track their orders by order number
    No authentication required
    """
    permission_classes = [permissions.AllowAny]
    
    def get(self, request, order_number):
        try:
            order = Order.objects.prefetch_related(
                'tracking_history'
            ).get(order_number=order_number)
        except Order.DoesNotExist:
            return api_response(
                is_success=False,
                error_message="Order not found. Please check your order number and try again.",
                status_code=status.HTTP_404_NOT_FOUND
            )
        
        serializer = PublicOrderDetailSerializer(order)
        
        return api_response(
            result=serializer.data,
            is_success=True,
            status_code=status.HTTP_200_OK
        )
