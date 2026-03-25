from rest_framework import serializers
from decimal import Decimal
from datetime import timedelta
from django.db import transaction
from django.utils import timezone
from .models import (
    Order,
    OrderRequest,
    OrderTracking,
    TransportBucket,
    BucketStop,
    BucketOrder,
    BucketTracking
)
from pricings.models import LocationPricing
from pricings.services import PricingEstimationService, PricingEstimationError
from myproject.utils import format_datetime


class ManualOrderCreateSerializer(serializers.ModelSerializer):
    """
    Serializer for creating manual orders
    """
    
    class Meta:
        model = Order
        fields = [
            # Sender Details
            'sender_name',
            'sender_phone',
            'sender_email',
            'sender_address',
            'sender_city',
            'sender_state',
            
            # Receiver Details
            'receiver_name',
            'receiver_phone',
            'receiver_email',
            'receiver_address',
            'receiver_city',
            'receiver_state',
            
            # Package Details
            'package_type',
            'weight',
            'length',
            'width',
            'height',
            'package_description',
            
            # Service
            'service_type',
            'payment_method',
            'payment_status',
        ]
    
    def validate_weight(self, value):
        """Validate weight based on service type"""
        if value <= 0:
            raise serializers.ValidationError("Weight must be greater than 0")
        return value
    
    def validate(self, data):
        """Cross-field validation"""
        service_type = data.get('service_type')
        weight = data.get('weight')
        
        # Validate weight limits based on service type
        if service_type == 'express' and weight > 25:
            raise serializers.ValidationError({
                'weight': 'Express delivery cannot exceed 25 kg'
            })
        elif service_type == 'standard' and weight > 50:
            raise serializers.ValidationError({
                'weight': 'Standard delivery cannot exceed 50 kg'
            })
        
        # Validate sender and receiver are different
        if (data.get('sender_city', '').lower() == data.get('receiver_city', '').lower() and
            data.get('sender_phone') == data.get('receiver_phone')):
            raise serializers.ValidationError(
                "Sender and receiver cannot be the same (same city, and phone)"
            )
        
        return data
    
    @transaction.atomic
    def create(self, validated_data):
        """Create manual order with automatic price calculation"""
        # Get courier provider from request context
        request = self.context.get('request')
        courier_provider = request.courier
        
        # Calculate price using pricing service
        try:
            price_estimation = PricingEstimationService.estimate_price(
                package_type=validated_data['package_type'],
                weight=validated_data['weight'],
                pickup_city=validated_data['sender_city'],
                pickup_state=validated_data['sender_state'],
                delivery_city=validated_data['receiver_city'],
                delivery_state=validated_data['receiver_state'],
                service_type=validated_data['service_type'],
                length=validated_data.get('length'),
                width=validated_data.get('width'),
                height=validated_data.get('height'),
            )
            
            total_price = Decimal(str(price_estimation['total_price']))
 
        except PricingEstimationError as e:
            raise serializers.ValidationError({
                'pricing_error': str(e)
            })
        
        if validated_data['service_type'] == Order.ServiceType.EXPRESS:
            estimated_delivery_hours = 24
        elif validated_data['service_type'] == Order.ServiceType.STANDARD:
            estimated_delivery_hours = 48
        
        # Create order with calculated price
        order = Order.objects.create(
            **validated_data,
            order_type=Order.OrderType.MANUAL,
            courier_provider=courier_provider,
            total_price=total_price,
            estimated_delivery_hours=estimated_delivery_hours,
            status=Order.OrderStatus.CONFIRMED,
            created_by=request.user if hasattr(request.user, 'courier_staff') else None,
        )
        
        # Create initial tracking entry with customer-friendly message
        OrderTracking.objects.create(
            order=order,
            status=Order.OrderStatus.CONFIRMED,
            location_city=validated_data['sender_city'],
            remarks=f"Your order has been confirmed! We have received your shipment at {validated_data['sender_city']} and it will be processed shortly.",
        )
        
        return order


class OrderListSerializer(serializers.ModelSerializer):
    """Compact serializer for order lists"""
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    package_type_display = serializers.CharField(source='get_package_type_display', read_only=True)
    service_type_display = serializers.CharField(source='get_service_type_display', read_only=True)
    payment_status_display = serializers.CharField(source='get_payment_status_display', read_only=True)
    created_at = serializers.SerializerMethodField()
    
    class Meta:
        model = Order
        fields = [
            'id',
            'order_number',
            'status_display',
            'sender_name',
            'sender_city',
            'sender_phone',
            'receiver_name',
            'receiver_city',
            'receiver_phone',
            'package_type_display',
            'service_type_display',
            'payment_status_display',
            'total_price',
            'weight',
            'created_at'
        ]
    
    def get_created_at(self, obj):
        return format_datetime(obj.created_at)



class OrderDetailSerializer(serializers.ModelSerializer):
    """
    Detailed serializer for manual order display
    """
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    package_type_display = serializers.CharField(source='get_package_type_display', read_only=True)
    service_type_display = serializers.CharField(source='get_service_type_display', read_only=True)
    payment_method_display = serializers.CharField(source='get_payment_method_display', read_only=True)
    payment_status_display = serializers.CharField(source='get_payment_status_display', read_only=True)
    order_type_display = serializers.CharField(source='get_order_type_display', read_only=True)
    
    courier_provider_name = serializers.CharField(source='courier_provider.name', read_only=True)
    created_by_name = serializers.SerializerMethodField()
    created_at = serializers.SerializerMethodField()
    updated_at = serializers.SerializerMethodField()
    confirmed_at = serializers.SerializerMethodField()
    picked_up_at = serializers.SerializerMethodField()
    delivered_at = serializers.SerializerMethodField()
    
    class Meta:
        model = Order
        fields = [
            'id',
            'order_number',
            'order_type_display',
            'status_display',
            
            # Sender
            'sender_name',
            'sender_phone',
            'sender_email',
            'sender_address',
            'sender_city',
            'sender_state',
            
            # Receiver
            'receiver_name',
            'receiver_phone',
            'receiver_email',
            'receiver_address',
            'receiver_city',
            'receiver_state',
            
            # Package
            'package_type_display',
            'weight',
            'length',
            'width',
            'height',
            'package_description',
            
            # Service
            'service_type_display',
            'estimated_delivery_hours',
            'total_price',
            
            # Payment
            'payment_method_display',
            'payment_status_display',
            
            # Courier
            'courier_provider_name',
            'created_by_name',
            
            # Timestamps
            'created_at',
            'updated_at',
            'confirmed_at',
            'picked_up_at',
            'delivered_at',
        ]
        read_only_fields = ['id', 'order_number', 'created_at', 'updated_at']
    
    def get_created_by_name(self, obj):
        if obj.created_by:
            return obj.created_by.full_name
        return None
    
    def get_created_at(self, obj):
        return format_datetime(obj.created_at)
    
    def get_updated_at(self, obj):
        return format_datetime(obj.updated_at)
    
    def get_confirmed_at(self, obj):
        return format_datetime(obj.confirmed_at)
    
    def get_picked_up_at(self, obj):
        return format_datetime(obj.picked_up_at)
    
    def get_delivered_at(self, obj):
        return format_datetime(obj.delivered_at)


class OrderTrackingSerializer(serializers.ModelSerializer):
    """
    Serializer for order tracking history
    """
    created_at = serializers.SerializerMethodField()
    
    class Meta:
        model = OrderTracking
        fields = [
            'id',
            'status',
            'location_city',
            'remarks',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']
    
    def get_created_at(self, obj):
        return format_datetime(obj.created_at)



# ===== ONLINE ORDER REQUEST SERIALIZERS =====

class OrderRequestCreateSerializer(serializers.ModelSerializer):
    """
    Serializer for consumer to submit an online order request.
    The backend calculates the estimated price from the submitted shipment details.
    """

    class Meta:
        model = OrderRequest
        fields = [
            # Pickup
            'pickup_name',
            'pickup_phone',
            'pickup_address',
            'pickup_city',
            'pickup_state',
            'pickup_latitude',
            'pickup_longitude',
            # Delivery
            'delivery_name',
            'delivery_phone',
            'delivery_address',
            'delivery_city',
            'delivery_state',
            'delivery_latitude',
            'delivery_longitude',
            # Package
            'package_type',
            'weight',
            'length',
            'width',
            'height',
            'package_description',
            # Service & Pricing
            'service_type',
            'estimated_price',
        ]

    def validate_weight(self, value):
        if value <= 0:
            raise serializers.ValidationError("Weight must be greater than 0.")
        return value

    def validate_estimated_price(self, value):
        if value <= 0:
            raise serializers.ValidationError("Estimated price must be greater than 0.")
        return value

    def validate(self, data):
        service_type = data.get('service_type')
        weight = data.get('weight')
        if service_type == OrderRequest.ServiceType.EXPRESS and weight > 25:
            raise serializers.ValidationError({'weight': 'Express delivery cannot exceed 25 kg.'})
        if service_type == OrderRequest.ServiceType.STANDARD and weight > 50:
            raise serializers.ValidationError({'weight': 'Standard delivery cannot exceed 50 kg.'})
        return data

    @transaction.atomic
    def create(self, validated_data):
        request = self.context['request']
        return OrderRequest.objects.create(
            **validated_data,
            consumer=request.user,
            expires_at=timezone.now() + timedelta(hours=24),
        )


class OrderRequestHistorySerializer(serializers.ModelSerializer):
    """
    Lightweight serializer for the consumer's request history list.
    """
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    package_type_display = serializers.CharField(source='get_package_type_display', read_only=True)
    service_type_display = serializers.CharField(source='get_service_type_display', read_only=True)
    order_number = serializers.SerializerMethodField()
    payment_status = serializers.SerializerMethodField()
    payment_status_display = serializers.SerializerMethodField()
    payment_method = serializers.SerializerMethodField()
    payment_method_display = serializers.SerializerMethodField()
    created_at = serializers.SerializerMethodField()
    expires_at = serializers.SerializerMethodField()
    responded_at = serializers.SerializerMethodField()

    class Meta:
        model = OrderRequest
        fields = [
            'id',
            'request_number',
            'status_display',
            'pickup_city',
            'delivery_city',
            'package_type_display',
            'service_type_display',
            'estimated_price',
            'order_number',
            'payment_status',
            'payment_status_display',
            'payment_method',
            'payment_method_display',
            'created_at',
            'expires_at',
            'responded_at',
        ]
        read_only_fields = fields

    def get_order_number(self, obj):
        if hasattr(obj, 'order') and obj.order:
            return obj.order.order_number
        return None

    def get_payment_status(self, obj):
        if hasattr(obj, 'order') and obj.order:
            return obj.order.payment_status
        return None

    def get_payment_status_display(self, obj):
        if hasattr(obj, 'order') and obj.order:
            return obj.order.get_payment_status_display()
        return None

    def get_payment_method(self, obj):
        if hasattr(obj, 'order') and obj.order:
            return obj.order.payment_method
        return None

    def get_payment_method_display(self, obj):
        if hasattr(obj, 'order') and obj.order:
            return obj.order.get_payment_method_display()
        return None

    def get_created_at(self, obj):
        return format_datetime(obj.created_at)

    def get_expires_at(self, obj):
        return format_datetime(obj.expires_at)

    def get_responded_at(self, obj):
        return format_datetime(obj.responded_at)


class OrderRequestDetailSerializer(serializers.ModelSerializer):
    """
    Read serializer for a consumer's order request, including resolved order number
    when the request has been accepted.
    """
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    package_type_display = serializers.CharField(source='get_package_type_display', read_only=True)
    service_type_display = serializers.CharField(source='get_service_type_display', read_only=True)
    accepted_by_courier_name = serializers.SerializerMethodField()
    order_number = serializers.SerializerMethodField()
    created_at = serializers.SerializerMethodField()
    expires_at = serializers.SerializerMethodField()
    responded_at = serializers.SerializerMethodField()

    class Meta:
        model = OrderRequest
        fields = [
            'id',
            'request_number',
            'status_display',
            # Pickup
            'pickup_name',
            'pickup_phone',
            'pickup_address',
            'pickup_city',
            'pickup_state',
            'pickup_latitude',
            'pickup_longitude',
            # Delivery
            'delivery_name',
            'delivery_phone',
            'delivery_address',
            'delivery_city',
            'delivery_state',
            'delivery_latitude',
            'delivery_longitude',
            # Package
            'package_type_display',
            'weight',
            'length',
            'width',
            'height',
            'package_description',
            # Service & Pricing
            'service_type_display',
            'estimated_price',
            # Response info
            'accepted_by_courier_name',
            'rejection_reason',
            'order_number',
            # Timestamps
            'created_at',
            'expires_at',
            'responded_at',
        ]
        read_only_fields = fields

    def get_accepted_by_courier_name(self, obj):
        return obj.accepted_by.name if obj.accepted_by else None

    def get_order_number(self, obj):
        """Return the resulting order number once the request has been accepted."""
        if hasattr(obj, 'order') and obj.order:
            return obj.order.order_number
        return None

    def get_created_at(self, obj):
        return format_datetime(obj.created_at)

    def get_expires_at(self, obj):
        return format_datetime(obj.expires_at)

    def get_responded_at(self, obj):
        return format_datetime(obj.responded_at)


class NearbyOrderRequestListSerializer(serializers.ModelSerializer):
    """
    Lightweight read serializer for courier nearby request feed.
    Requests are visible when pickup city/state matches courier city/state.
    """
    package_type_display = serializers.CharField(source='get_package_type_display', read_only=True)
    service_type_display = serializers.CharField(source='get_service_type_display', read_only=True)
    created_at = serializers.SerializerMethodField()
    expires_at = serializers.SerializerMethodField()

    class Meta:
        model = OrderRequest
        fields = [
            'id',
            'request_number',
            'pickup_city',
            'pickup_state',
            'delivery_city',
            'delivery_state',
            'package_type_display',
            'weight',
            'service_type_display',
            'estimated_price',
            'created_at',
            'expires_at',
        ]
        read_only_fields = fields

    def get_created_at(self, obj):
        return format_datetime(obj.created_at)

    def get_expires_at(self, obj):
        return format_datetime(obj.expires_at)


class NearbyOrderRequestDetailSerializer(serializers.ModelSerializer):
    """
    Detail read serializer for courier nearby request view.
    """
    package_type_display = serializers.CharField(source='get_package_type_display', read_only=True)
    service_type_display = serializers.CharField(source='get_service_type_display', read_only=True)
    created_at = serializers.SerializerMethodField()
    expires_at = serializers.SerializerMethodField()

    class Meta:
        model = OrderRequest
        fields = [
            'id',
            'request_number',
            # Pickup
            'pickup_name',
            'pickup_phone',
            'pickup_address',
            'pickup_city',
            'pickup_state',
            'pickup_latitude',
            'pickup_longitude',
            # Delivery
            'delivery_name',
            'delivery_phone',
            'delivery_address',
            'delivery_city',
            'delivery_state',
            'delivery_latitude',
            'delivery_longitude',
            # Package
            'package_type_display',
            'weight',
            'length',
            'width',
            'height',
            'package_description',
            # Service/Pricing
            'service_type_display',
            'estimated_price',
            # Timestamps
            'created_at',
            'expires_at',
        ]
        read_only_fields = fields

    def get_created_at(self, obj):
        return format_datetime(obj.created_at)

    def get_expires_at(self, obj):
        return format_datetime(obj.expires_at)


class NearbyOrderRequestActionSerializer(serializers.Serializer):
    """
    Serializer for courier action on nearby order request.
    """
    ACTION_ACCEPT = 'accept'
    ACTION_DECLINE = 'decline'
    ACTION_IGNORE = 'ignore'

    action = serializers.ChoiceField(
        choices=[
            (ACTION_ACCEPT, 'Accept'),
            (ACTION_DECLINE, 'Decline'),
            (ACTION_IGNORE, 'Ignore'),
        ]
    )
    reason = serializers.CharField(required=False, allow_blank=True, max_length=500)


# ===== BUCKET MANAGEMENT SERIALIZERS =====

class BucketStopSerializer(serializers.ModelSerializer):
    """Serializer for bucket stop information"""
    orders_count = serializers.SerializerMethodField()
    
    class Meta:
        model = BucketStop
        fields = ['id', 'city', 'state', 'stop_order', 'orders_count']
        read_only_fields = ['id']
    
    def get_orders_count(self, obj):
        return obj.orders_for_this_stop.count()
    
    def validate_city(self, value):
        """Validate that city exists in LocationPricing (serviceable locations)"""
        if not LocationPricing.objects.filter(city__iexact=value, is_active=True).exists():
            raise serializers.ValidationError(
                f"City '{value}' is not in our serviceable locations. Please add it to Location Pricing first."
            )
        return value
    
    def validate_state(self, value):
        """Validate that state is provided"""
        if not value or not value.strip():
            raise serializers.ValidationError("State is required for each stop.")
        return value


class BucketOrderSerializer(serializers.ModelSerializer):
    """Serializer for orders in a bucket"""
    order_number = serializers.CharField(source='order.order_number', read_only=True)
    receiver_city = serializers.CharField(source='order.receiver_city', read_only=True)
    receiver_name = serializers.CharField(source='order.receiver_name', read_only=True)
    package_type = serializers.CharField(source='order.get_package_type_display', read_only=True)
    weight = serializers.DecimalField(source='order.weight', max_digits=10, decimal_places=2, read_only=True)
    added_at = serializers.SerializerMethodField()
    
    class Meta:
        model = BucketOrder
        fields = [
            'id',
            'order_number',
            'receiver_city',
            'receiver_name',
            'package_type',
            'weight',
            'added_at'
        ]
        read_only_fields = ['id', 'added_at']
    
    def get_added_at(self, obj):
        return format_datetime(obj.added_at)


class TransportBucketCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating a transport bucket"""
    stops = BucketStopSerializer(many=True, required=True)
    
    class Meta:
        model = TransportBucket
        fields = ['origin_city', 'origin_state', 'stops']
    
    def validate_origin_city(self, value):
        """Validate that origin city exists in LocationPricing (serviceable locations)"""
        if not LocationPricing.objects.filter(city__iexact=value, is_active=True).exists():
            raise serializers.ValidationError(
                f"Origin city '{value}' is not in our serviceable locations. Please add it to Location Pricing first."
            )
        return value
    
    def validate_origin_state(self, value):
        """Validate that origin state is provided"""
        if not value or not value.strip():
            raise serializers.ValidationError("Origin state is required.")
        return value
    
    def validate(self, data):
        """Cross-field validation for bucket creation"""
        origin_city = data.get('origin_city')
        stops = data.get('stops', [])
        
        if not stops:
            raise serializers.ValidationError({
                'stops': 'At least one stop is required for the bucket route.'
            })
        
        
        # Check origin city is not in stops
        stop_cities = [stop['city'].lower() for stop in stops]
        if origin_city.lower() in stop_cities:
            raise serializers.ValidationError({
                'stops': f"Departing location '{origin_city}' should not be included in stops."
            })
        
        return data
    
    @transaction.atomic
    def create(self, validated_data):
        stops_data = validated_data.pop('stops', [])
        request = self.context.get('request')
        
        # Create bucket
        bucket = TransportBucket.objects.create(
            **validated_data,
            courier_provider=request.courier,
            created_by=request.user
        )
        
        # Create stops if provided
        for stop_data in stops_data:
            BucketStop.objects.create(bucket=bucket, **stop_data)
        
        return bucket


class TransportBucketDetailSerializer(serializers.ModelSerializer):
    """Detailed bucket information"""
    stops = BucketStopSerializer(many=True, read_only=True)
    orders = BucketOrderSerializer(source='bucket_orders', many=True, read_only=True)
    order_count = serializers.IntegerField(read_only=True)
    created_by_name = serializers.SerializerMethodField()
    created_at = serializers.SerializerMethodField()
    closed_at = serializers.SerializerMethodField()
    
    class Meta:
        model = TransportBucket
        fields = [
            'id',
            'bucket_number',
            'origin_city',
            'origin_state',
            'stops',
            'orders',
            'order_count',
            'created_by_name',
            'created_at',
            'closed_at'
        ]
        read_only_fields = ['id', 'bucket_number', 'order_count']
    
    def get_created_by_name(self, obj):
        if obj.created_by:
            return obj.created_by.full_name
        return None
    
    def get_created_at(self, obj):
        return format_datetime(obj.created_at)
    
    def get_closed_at(self, obj):
        return format_datetime(obj.closed_at)


class AddOrderToBucketSerializer(serializers.Serializer):
    """Serializer for adding orders to a bucket"""
    order_numbers = serializers.ListField(
        child=serializers.CharField(max_length=50),
        min_length=1,
        help_text="List of order numbers to add to bucket"
    )
    
    def validate_order_numbers(self, value):
        """Validate that all orders exist and can be added"""
        request = self.context.get('request')
        courier_provider = request.courier
        
        # Check all orders exist and belong to this courier
        orders = Order.objects.filter(
            order_number__in=value,
            courier_provider=courier_provider
        )
        
        if orders.count() != len(value):
            found_numbers = set(orders.values_list('order_number', flat=True))
            missing = set(value) - found_numbers
            raise serializers.ValidationError(
                f"Orders not found or don't belong to your company: {', '.join(missing)}"
            )
        
        # Check orders are in valid status (not delivered, cancelled, etc.)
        invalid_orders = orders.exclude(
            status__in=[
                Order.OrderStatus.CONFIRMED,
                Order.OrderStatus.PICKED_UP,
                Order.OrderStatus.AT_ORIGIN_HUB
            ]
        )
        
        if invalid_orders.exists():
            invalid_numbers = invalid_orders.values_list('order_number', flat=True)
            raise serializers.ValidationError(
                f"Orders are not in valid status for bucket: {', '.join(invalid_numbers)}"
            )
        
        return value


class BucketTrackingSerializer(serializers.ModelSerializer):
    """Serializer for bucket tracking events"""
    action_display = serializers.CharField(source='get_action_display', read_only=True)
    scanned_by_name = serializers.SerializerMethodField()
    bucket_number = serializers.CharField(source='bucket.bucket_number', read_only=True)
    stop_city = serializers.CharField(source='bucket_stop.city', read_only=True, allow_null=True)
    created_at = serializers.SerializerMethodField()
    
    class Meta:
        model = BucketTracking
        fields = [
            'id',
            'bucket_number',
            'action',
            'action_display',
            'location_city',
            'stop_city',
            'orders_updated_count',
            'notes',
            'scanned_by_name',
            'created_at'
        ]
        read_only_fields = ['id', 'orders_updated_count']
    
    def get_scanned_by_name(self, obj):
        if obj.scanned_by:
            return obj.scanned_by.full_name
        return None
    
    def get_created_at(self, obj):
        return format_datetime(obj.created_at)


class BucketLocationUpdateSerializer(serializers.Serializer):
    """Serializer for updating bucket location and tracking status"""
    action = serializers.ChoiceField(choices=BucketTracking.ScanAction.choices)
    location_city = serializers.CharField(max_length=100)
    bucket_stop_id = serializers.IntegerField(required=False, allow_null=True)
    
    def validate(self, data):
        """Validate bucket location update data"""
        action = data.get('action')
        bucket_stop_id = data.get('bucket_stop_id')
        
        # PARTIAL_UNLOAD requires a bucket_stop
        if action == BucketTracking.ScanAction.PARTIAL_UNLOAD and not bucket_stop_id:
            raise serializers.ValidationError({
                'bucket_stop_id': 'Required for partial unload action'
            })
        
        # Validate bucket_stop belongs to this bucket
        if bucket_stop_id:
            bucket = self.context.get('bucket')
            if not bucket.stops.filter(id=bucket_stop_id).exists():
                raise serializers.ValidationError({
                    'bucket_stop_id': 'Stop does not belong to this bucket'
                })
        
        return data


# ===== CUSTOMER TRACKING SERIALIZERS =====

class PublicOrderTrackingSerializer(serializers.ModelSerializer):
    """Public-facing order tracking for customers"""
    status = serializers.CharField(source='get_status_display', read_only=True)
    created_at = serializers.SerializerMethodField()
    
    class Meta:
        model = OrderTracking
        fields = [
            'status',
            'location_city',
            'remarks',
            'created_at'
        ]
    
    def get_created_at(self, obj):
        return format_datetime(obj.created_at)


# class PublicOrderDetailSerializer(serializers.ModelSerializer):
#     """Public order details for customer tracking"""
#     status_display = serializers.CharField(source='get_status_display', read_only=True)
#     package_type_display = serializers.CharField(source='get_package_type_display', read_only=True)
#     service_type_display = serializers.CharField(source='get_service_type_display', read_only=True)
#     tracking_history = PublicOrderTrackingSerializer(many=True, read_only=True)
#     created_at = serializers.SerializerMethodField()
#     estimated_delivery_date = serializers.SerializerMethodField()
    
#     class Meta:
#         model = Order
#         fields = [
#             'order_number',
#             'status',
#             'status_display',
            
#             # Limited sender info (privacy)
#             'sender_city',
#             'sender_state',
            
#             # Receiver info
#             'receiver_name',
#             'receiver_city',
#             'receiver_state',
#             'receiver_phone',
            
#             # Package info
#             'package_type',
#             'package_type_display',
#             'weight',
            
#             # Service
#             'service_type',
#             'service_type_display',
#             'estimated_delivery_hours',
#             'estimated_delivery_date',
            
#             # Tracking
#             'tracking_history',
#             'created_at',
#         ]
    
#     def get_created_at(self, obj):
#         return format_datetime(obj.created_at)
    
#     def get_estimated_delivery_date(self, obj):
#         """Calculate estimated delivery date"""
#         from datetime import timedelta
#         if obj.created_at and obj.estimated_delivery_hours:
#             estimated_date = obj.created_at + timedelta(hours=obj.estimated_delivery_hours)
#             return format_datetime(estimated_date)
#         return None