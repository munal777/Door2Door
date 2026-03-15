from rest_framework import generics, status, permissions
from rest_framework.views import APIView
from django.utils import timezone
from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
import threading
import logging

from .models import (
    Order,
    OrderRequest,
    OrderRequestCourierResponse,
    OrderTracking,
    TransportBucket,
    BucketOrder,
    BucketStop,
)
from .serializers import (
    ManualOrderCreateSerializer,
    OrderDetailSerializer,
    OrderTrackingSerializer,
    OrderRequestCreateSerializer,
    OrderRequestHistorySerializer,
    OrderRequestDetailSerializer,
    NearbyOrderRequestListSerializer,
    NearbyOrderRequestDetailSerializer,
    NearbyOrderRequestActionSerializer,
    TransportBucketCreateSerializer,
    TransportBucketDetailSerializer,
    AddOrderToBucketSerializer,
    BucketLocationUpdateSerializer,
    BucketTrackingSerializer,
    PublicOrderTrackingSerializer,
    OrderListSerializer,
)
from .services import BucketTrackingService, OrderRequestVisibilityService
from accounts.services import PushNotificationService
from myproject.utils import api_response
from myproject.permissions import HasOrderManagementPermission, IsConsumer
from .paginations import StandardResultsSetPagination


logger = logging.getLogger(__name__)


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
        
        order = serializer.save()
        order.confirmed_at = timezone.now()
        order.save()
        
        # Return detailed response
        detail_serializer = OrderDetailSerializer(order)
        
        return api_response(
            result=detail_serializer.data,
            is_success=True,
            status_code=status.HTTP_201_CREATED
        )

class OrderListAPIView(generics.ListAPIView):
    """
    List all orders for the courier provider
    """
    serializer_class = OrderListSerializer
    permission_classes = [permissions.IsAuthenticated, HasOrderManagementPermission]
    pagination_class = StandardResultsSetPagination

    def get_queryset(self):
        courier_provider = self.request.courier
        
        # Base queryset - only manual orders for this courier
        queryset = Order.objects.filter(
            courier_provider=courier_provider,
        ).select_related(
            'courier_provider',
            'created_by'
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
        queryset = self.filter_queryset(self.get_queryset())
        
        # Apply pagination
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            # Get the paginated response data
            paginated_response = self.paginator.get_paginated_response(serializer.data)
            # Wrap in custom api_response format
            return api_response(
                result=paginated_response.data,
                is_success=True,
                status_code=status.HTTP_200_OK
            )
        
        # Non-paginated response
        serializer = self.get_serializer(queryset, many=True)
        return api_response(
            result=serializer.data,
            is_success=True,
            status_code=status.HTTP_200_OK
        )


class OrderDetailAPIView(generics.RetrieveAPIView):
    """
    Get detailed information about a specific order
    """
    serializer_class = OrderDetailSerializer
    permission_classes = [permissions.IsAuthenticated, HasOrderManagementPermission]
    lookup_field = 'order_number'
    
    def get_queryset(self):
        courier_provider = self.request.courier
        
        return Order.objects.filter(
            courier_provider=courier_provider,
        ).select_related(
            'courier_provider',
            'created_by'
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
        
        # Add tracking entry with customer-friendly message
        payment_messages = {
            Order.PaymentStatus.PAID: "Your payment has been confirmed. Thank you for your payment!",
            Order.PaymentStatus.PENDING: "Payment is pending for this order.",
            Order.PaymentStatus.REFUNDED: "Your payment has been refunded."
        }
        
        OrderTracking.objects.create(
            order=order,
            status=order.status,
            location_city=order.sender_city,
            remarks=payment_messages.get(payment_status, f"Payment status updated to {order.get_payment_status_display()}."),
        )
        
        serializer = OrderDetailSerializer(order)
        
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
            status_code=status.HTTP_201_CREATED
        )


class TransportBucketListAPIView(generics.ListAPIView):
    """
    List all transport buckets for courier provider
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
        
        return api_response(
            result=response_data,
            is_success=True,
            status_code=status.HTTP_200_OK
        )


class AddOrdersToBucketAPIView(APIView):
    """
    Add multiple orders to a bucket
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
                remarks=f"Package received at {bucket.origin_city} sorting facility and your shipment is being prepared for dispatch to the destination hub."
            )
            
            added_count += 1

        # Return updated bucket details
        detail_serializer = TransportBucketDetailSerializer(bucket)
        
        return api_response(
            result=detail_serializer.data,
            is_success=True,
            status_code=status.HTTP_200_OK
        )


class UpdateBucketLocationAPIView(APIView):
    """
    Update bucket location and status, which updates all orders inside
    Supports both QR code scanning and manual entry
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
        
        # Validate location update data
        serializer = BucketLocationUpdateSerializer(data=request.data, context={'bucket': bucket})
        
        if not serializer.is_valid():
            return api_response(
                is_success=False,
                error_message=serializer.errors,
                status_code=status.HTTP_400_BAD_REQUEST
            )
        
        action = serializer.validated_data['action']
        location_city = serializer.validated_data['location_city']
        bucket_stop_id = serializer.validated_data.get('bucket_stop_id')
        
        # Get bucket stop if provided
        bucket_stop = None
        if bucket_stop_id:
            bucket_stop = BucketStop.objects.get(id=bucket_stop_id)
        
        # Record tracking event using service
        result = BucketTrackingService.record_tracking_event(
            bucket=bucket,
            action=action,
            location_city=location_city,
            updated_by=request.user,
            bucket_stop=bucket_stop
        )

        # Handle duplicate or skipped scans
        if result.get('duplicate'):
            return api_response(
                error_message=result.get('message'),
                is_success=False,
                status_code=status.HTTP_409_CONFLICT  # More appropriate for duplicates
            )
        
        if result.get('skipped'):
            return api_response(
                error_message=result.get('message'),
                is_success=False,
                status_code=status.HTTP_200_OK  # Not an error, just no action taken
            )
        
        return api_response(
            result=result,
            is_success=True,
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
            status_code=status.HTTP_200_OK
        )


# ===== PUBLIC CUSTOMER TRACKING VIEWS =====

class PublicOrderTrackingAPIView(APIView):
    """
    Public API for customers to track their orders by order number
    """
    permission_classes = [permissions.AllowAny]
    
    def get(self, request, order_number):
        # Get all tracking history for the order
        order_tracking = OrderTracking.objects.filter(
            order__order_number=order_number
        ).order_by('-created_at')
        
        if not order_tracking.exists():
            return api_response(
                is_success=False,
                error_message="Order not found. Please check your order number and try again.",
                status_code=status.HTTP_404_NOT_FOUND
            )

        serializer = PublicOrderTrackingSerializer(order_tracking, many=True)
        
        return api_response(
            result=serializer.data,
            is_success=True,
            status_code=status.HTTP_200_OK
        )


# ===== ONLINE ORDER REQUEST VIEWS (CONSUMER) =====

class OrderRequestCreateAPIView(generics.CreateAPIView):
    """
    Consumer submits an online delivery order request.
    """
    serializer_class = OrderRequestCreateSerializer
    permission_classes = [permissions.IsAuthenticated, IsConsumer]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if not serializer.is_valid():
            return api_response(
                is_success=False,
                error_message={
                    'message': 'Order request submission failed.',
                    'errors': serializer.errors,
                },
                status_code=status.HTTP_400_BAD_REQUEST,
            )
        serializer.save()
        return api_response(
            result={
                'message': 'Order request submitted successfully.',
            },
            is_success=True,
            status_code=status.HTTP_201_CREATED,
        )


class ConsumerOrderRequestHistoryAPIView(generics.ListAPIView):
    """
    Consumer lists their own order requests.
    """
    serializer_class = OrderRequestHistorySerializer
    permission_classes = [permissions.IsAuthenticated, IsConsumer]

    def get_queryset(self):
        queryset = OrderRequest.objects.filter(consumer=self.request.user).select_related('order')
        status_filter = self.request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        return queryset

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())
        serializer = self.get_serializer(queryset, many=True)
        return api_response(result=serializer.data, is_success=True, status_code=status.HTTP_200_OK)


class ConsumerOrderRequestDetailAPIView(generics.RetrieveAPIView):
    """
    Consumer views details of a specific order request.
    GET /orders/requests/<request_number>/

    If the request was accepted, the response includes the resulting order_number.
    """
    serializer_class = OrderRequestDetailSerializer
    permission_classes = [permissions.IsAuthenticated, IsConsumer]
    lookup_field = 'request_number'

    def get_queryset(self):
        return OrderRequest.objects.filter(consumer=self.request.user).select_related('accepted_by', 'order')

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        return api_response(
            result=self.get_serializer(instance).data,
            is_success=True,
            status_code=status.HTTP_200_OK,
        )


class CancelOrderRequestAPIView(APIView):
    """
    Consumer cancels a pending order request.
    """
    permission_classes = [permissions.IsAuthenticated, IsConsumer]

    def patch(self, request, request_number):
        try:
            order_request = OrderRequest.objects.get(
                request_number=request_number,
                consumer=request.user,
            )
        except OrderRequest.DoesNotExist:
            return api_response(
                is_success=False,
                error_message="Order request not found.",
                status_code=status.HTTP_404_NOT_FOUND,
            )

        if order_request.status != OrderRequest.RequestStatus.PENDING:
            return api_response(
                is_success=False,
                error_message=(
                    f"Cannot cancel a request with status '{order_request.get_status_display()}'. "
                    "Only pending requests can be cancelled."
                ),
                status_code=status.HTTP_400_BAD_REQUEST,
            )

        order_request.status = OrderRequest.RequestStatus.REJECTED
        order_request.rejection_reason = "Cancelled by consumer."
        order_request.responded_at = timezone.now()
        order_request.save(update_fields=['status', 'rejection_reason', 'responded_at'])

        return api_response(
            result=OrderRequestDetailSerializer(order_request).data,
            is_success=True,
            status_code=status.HTTP_200_OK,
        )


class NearbyOrderRequestListAPIView(generics.ListAPIView):
    """
    Courier staff lists nearby online order requests by exact pickup city/state.
    Only active pending requests (not expired) are returned.
    """
    serializer_class = NearbyOrderRequestListSerializer
    permission_classes = [permissions.IsAuthenticated, HasOrderManagementPermission]

    def get_queryset(self):
        return OrderRequestVisibilityService.nearby_pending_requests_for_courier(
            self.request.courier
        )

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())
        serializer = self.get_serializer(queryset, many=True)
        return api_response(
            result=serializer.data,
            is_success=True,
            status_code=status.HTTP_200_OK,
        )


class NearbyOrderRequestDetailAPIView(generics.RetrieveAPIView):
    """
    Courier staff views a specific nearby online order request.
    Request must be pending, not expired, and in same pickup city/state.
    """
    serializer_class = NearbyOrderRequestDetailSerializer
    permission_classes = [permissions.IsAuthenticated, HasOrderManagementPermission]
    lookup_field = 'request_number'

    def get_queryset(self):
        return OrderRequestVisibilityService.nearby_pending_requests_for_courier(
            self.request.courier
        )

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        return api_response(
            result=self.get_serializer(instance).data,
            is_success=True,
            status_code=status.HTTP_200_OK,
        )


class NearbyOrderRequestActionAPIView(APIView):
    """
    Courier action on nearby order requests.
    """
    permission_classes = [permissions.IsAuthenticated, HasOrderManagementPermission]

    @staticmethod
    def _send_order_accepted_push_async(user_id: int, order_number: str):
        def _target():
            try:
                PushNotificationService.send_order_accepted_notification(
                    user_id=user_id,
                    order_number=order_number,
                )
            except Exception:
                logger.exception(
                    'Unexpected push notification error for order %s',
                    order_number,
                )

        threading.Thread(target=_target, daemon=True).start()

    @transaction.atomic
    def post(self, request, request_number):
        courier_provider = request.courier
        serializer = NearbyOrderRequestActionSerializer(data=request.data)

        if not serializer.is_valid():
            return api_response(
                is_success=False,
                error_message=serializer.errors,
                status_code=status.HTTP_400_BAD_REQUEST,
            )

        if not courier_provider:
            return api_response(
                is_success=False,
                error_message='Courier provider profile not found for this user.',
                status_code=status.HTTP_400_BAD_REQUEST,
            )

        action = serializer.validated_data['action']
        reason = serializer.validated_data.get('reason', '').strip()

        now = OrderRequestVisibilityService.expire_stale_pending_requests()

        # Lock the order request row to avoid concurrent accepts.
        try:
            order_request = OrderRequest.objects.select_for_update().get(
                request_number=request_number,
            )
        except OrderRequest.DoesNotExist:
            return api_response(
                is_success=False,
                error_message='Order request not found.',
                status_code=status.HTTP_404_NOT_FOUND,
            )

        in_nearby_scope = OrderRequestVisibilityService.is_request_in_courier_nearby_scope(
            order_request=order_request,
            courier_provider=courier_provider,
        )

        if action == NearbyOrderRequestActionSerializer.ACTION_ACCEPT:
            if not in_nearby_scope:
                return api_response(
                    is_success=False,
                    error_message='This request is not available for acceptance for your location or has already been handled.',
                    status_code=status.HTTP_400_BAD_REQUEST,
                )

            if order_request.status != OrderRequest.RequestStatus.PENDING or order_request.expires_at <= now:
                return api_response(
                    is_success=False,
                    error_message='This request is no longer available for acceptance.',
                    status_code=status.HTTP_400_BAD_REQUEST,
                )

            order_request.status = OrderRequest.RequestStatus.ACCEPTED
            order_request.accepted_by = courier_provider
            order_request.rejection_reason = ''
            accepted_at = timezone.now()
            order_request.responded_at = accepted_at
            order_request.save(update_fields=['status', 'accepted_by', 'rejection_reason', 'responded_at'])

            # Create operational order automatically for accepted online request
            order = getattr(order_request, 'order', None)
            if not order:
                estimated_delivery_hours = (
                    24
                    if order_request.service_type == Order.ServiceType.EXPRESS
                    else 48
                )

                order = Order.objects.create(
                    order_type=Order.OrderType.ONLINE,
                    order_request=order_request,
                    consumer=order_request.consumer,
                    sender_name=order_request.pickup_name,
                    sender_phone=order_request.pickup_phone,
                    sender_email='',
                    sender_address=order_request.pickup_address,
                    sender_city=order_request.pickup_city,
                    sender_state=order_request.pickup_state,
                    sender_latitude=order_request.pickup_latitude,
                    sender_longitude=order_request.pickup_longitude,
                    receiver_name=order_request.delivery_name,
                    receiver_phone=order_request.delivery_phone,
                    receiver_email='',
                    receiver_address=order_request.delivery_address,
                    receiver_city=order_request.delivery_city,
                    receiver_state=order_request.delivery_state,
                    receiver_latitude=order_request.delivery_latitude,
                    receiver_longitude=order_request.delivery_longitude,
                    package_type=order_request.package_type,
                    weight=order_request.weight,
                    length=order_request.length,
                    width=order_request.width,
                    height=order_request.height,
                    package_description=order_request.package_description,
                    service_type=order_request.service_type,
                    estimated_delivery_hours=estimated_delivery_hours,
                    total_price=order_request.estimated_price,
                    payment_method=Order.PaymentMethod.COD,
                    payment_status=Order.PaymentStatus.PENDING,
                    courier_provider=courier_provider,
                    status=Order.OrderStatus.CONFIRMED,
                    confirmed_at=accepted_at,
                    created_by=request.user,
                )

                OrderTracking.objects.create(
                    order=order,
                    status=Order.OrderStatus.CONFIRMED,
                    location_city=order.sender_city,
                    remarks=(
                        f"Your order request has been accepted by {courier_provider.name}. "
                        f"We have started processing your shipment from {order.sender_city}."
                    ),
                )

            self._send_order_accepted_push_async(
                user_id=order_request.consumer_id,
                order_number=order.order_number,
            )

            return api_response(
                result={
                    'message': 'Order request accepted successfully.',
                    'request_number': order_request.request_number,
                    'status': order_request.status,
                    'accepted_by': courier_provider.name,
                    'order_number': order.order_number,
                },
                is_success=True,
                status_code=status.HTTP_200_OK,
            )

        # Decline / Ignore are personal to courier; do not change global request status.
        if not in_nearby_scope:
            return api_response(
                is_success=False,
                error_message='This request is not available for your location or has already been handled.',
                status_code=status.HTTP_400_BAD_REQUEST,
            )

        response_type = (
            OrderRequestCourierResponse.ResponseType.DECLINED
            if action == NearbyOrderRequestActionSerializer.ACTION_DECLINE
            else OrderRequestCourierResponse.ResponseType.IGNORED
        )

        OrderRequestCourierResponse.objects.update_or_create(
            order_request=order_request,
            courier_provider=courier_provider,
            defaults={
                'response_type': response_type,
                'reason': reason,
            },
        )

        return api_response(
            result={
                'message': f"Order request {action}d for your courier account.",
                'request_number': order_request.request_number,
                'action': action,
            },
            is_success=True,
            status_code=status.HTTP_200_OK,
        )
