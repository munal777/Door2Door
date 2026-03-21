import random

from django.db import models
from django.core.validators import MinValueValidator
from django.utils.translation import gettext_lazy as _
from django.utils import timezone

from decimal import Decimal


class OrderRequest(models.Model):
    """
    Online order requests sent from consumer app
    Pending requests waiting for courier acceptance
    """
    class PackageType(models.TextChoices):
        DOCUMENT = 'document', _('Document')
        PACKAGE = 'package', _('Package')
    
    class ServiceType(models.TextChoices):
        STANDARD = 'standard', _('Standard')
        EXPRESS = 'express', _('Express')
    
    class RequestStatus(models.TextChoices):
        PENDING = 'pending', _('Pending')
        ACCEPTED = 'accepted', _('Accepted')
        REJECTED = 'rejected', _('Rejected')
        EXPIRED = 'expired', _('Expired')

    request_number = models.CharField(max_length=50, unique=True, editable=False)
    consumer = models.ForeignKey(
        'accounts.User',
        on_delete=models.CASCADE,
        related_name='order_requests'
    )
    
    # Pickup Details
    pickup_name = models.CharField(max_length=200)
    pickup_phone = models.CharField(max_length=20)
    pickup_address = models.TextField()
    pickup_city = models.CharField(max_length=100)
    pickup_state = models.CharField(max_length=100)
    pickup_latitude = models.DecimalField(max_digits=9, decimal_places=6)
    pickup_longitude = models.DecimalField(max_digits=9, decimal_places=6)
    
    # Delivery Details
    delivery_name = models.CharField(max_length=200)
    delivery_phone = models.CharField(max_length=20)
    delivery_address = models.TextField()
    delivery_city = models.CharField(max_length=100)
    delivery_state = models.CharField(max_length=100)
    delivery_latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    delivery_longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    
    # Package Details
    package_type = models.CharField(
        max_length=20,
        choices=PackageType.choices
    )
    weight = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.01'))]
    )
    length = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    width = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    height = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    package_description = models.TextField(blank=True)
    
    # Service & Pricing
    service_type = models.CharField(
        max_length=20,
        choices=ServiceType.choices
    )
    estimated_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
    )
    
    # Request Status
    status = models.CharField(
        max_length=20,
        choices=RequestStatus.choices,
        default=RequestStatus.PENDING
    )
    accepted_by = models.ForeignKey(
        'accounts.CourierProvider',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='accepted_requests'
    )
    rejection_reason = models.TextField(blank=True)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    responded_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        db_table = 'order_requests'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['status', 'created_at']),
            models.Index(fields=['consumer', 'status']),
        ]

    def __str__(self):
        return f"Request {self.request_number} - {self.get_status_display()}"

    def save(self, *args, **kwargs):
        if not self.request_number:
            self.request_number = self.generate_request_number()
        super().save(*args, **kwargs)

    @staticmethod
    def generate_request_number():
        """Generate unique 12-digit request number: MMDD + 4 random digits"""
        import random
        today = timezone.now().strftime('%m%d')
        random_digits = str(random.randint(1000, 9999))
        return f"{today}{random_digits}"


class OrderRequestCourierResponse(models.Model):
    """
    Courier-specific response to a nearby order request.
    Decline/ignore are personal actions and should not affect other couriers.
    """
    class ResponseType(models.TextChoices):
        DECLINED = 'declined', _('Declined')
        IGNORED = 'ignored', _('Ignored')

    order_request = models.ForeignKey(
        OrderRequest,
        on_delete=models.CASCADE,
        related_name='courier_responses'
    )
    courier_provider = models.ForeignKey(
        'accounts.CourierProvider',
        on_delete=models.CASCADE,
        related_name='order_request_responses'
    )
    response_type = models.CharField(max_length=20, choices=ResponseType.choices)
    reason = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'order_request_courier_responses'
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['order_request', 'courier_provider'],
                name='unique_order_request_courier_response',
            ),
        ]
        indexes = [
            models.Index(fields=['courier_provider', 'response_type']),
            models.Index(fields=['order_request', 'response_type']),
        ]

    def __str__(self):
        return f"{self.order_request.request_number} - {self.courier_provider.name} - {self.response_type}"


class Order(models.Model):
    """
    Main order model for both manual and online orders
    """
    class PackageType(models.TextChoices):
        DOCUMENT = 'document', _('Document')
        PACKAGE = 'package', _('Package')
    
    class ServiceType(models.TextChoices):
        STANDARD = 'standard', _('Standard')
        EXPRESS = 'express', _('Express')
    
    class OrderType(models.TextChoices):
        MANUAL = 'manual', _('Manual Order')
        ONLINE = 'online', _('Online Order')

    class OrderStatus(models.TextChoices):
        PENDING = 'pending', _('Pending')
        CONFIRMED = 'confirmed', _('Confirmed')
        PICKUP_ASSIGNED = 'pickup_assigned', _('Pickup Assigned')
        PICKED_UP = 'picked_up', _('Picked Up')
        AT_ORIGIN_HUB = 'at_origin_hub', _('At Origin Hub')
        IN_TRANSIT = 'in_transit', _('In Transit')
        AT_DESTINATION_HUB = 'at_destination_hub', _('At Destination Hub')
        OUT_FOR_DELIVERY = 'out_for_delivery', _('Out for Delivery')
        DELIVERED = 'delivered', _('Delivered')
        CANCELLED = 'cancelled', _('Cancelled')
        RETURNED = 'returned', _('Returned')

    class PaymentMethod(models.TextChoices):
        COD = 'cod', _('Cash on Delivery')
        ESEWA = 'esewa', _('eSewa')

    class PaymentStatus(models.TextChoices):
        PENDING = 'pending', _('Pending')
        PAID = 'paid', _('Paid')
        REFUNDED = 'refunded', _('Refunded')

    # Order Identification
    order_number = models.CharField(
        max_length=50,
        unique=True,
        editable=False,
        db_index=True,
        help_text=_('Unique order number used for tracking and QR code generation')
    )
    
    order_type = models.CharField(max_length=20, choices=OrderType.choices)
    order_request = models.OneToOneField(
        OrderRequest,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='order'
    )
    
    # Customer Information (only for online orders)
    consumer = models.ForeignKey(
        'accounts.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='orders',
        help_text=_('Required for online orders, not needed for manual orders')
    )
    
    # Sender Details (Pickup Information)
    sender_name = models.CharField(max_length=200)
    sender_phone = models.CharField(max_length=20)
    sender_email = models.EmailField(blank=True)
    sender_address = models.TextField()
    sender_city = models.CharField(max_length=100)
    sender_state = models.CharField(max_length=100)
    sender_latitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
    )
    sender_longitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
    )
    
    # Receiver Details (Delivery Information)
    receiver_name = models.CharField(max_length=200)
    receiver_phone = models.CharField(max_length=20)
    receiver_email = models.EmailField(blank=True)
    receiver_address = models.TextField()
    receiver_city = models.CharField(max_length=100)
    receiver_state = models.CharField(max_length=100)
    receiver_latitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
    )
    receiver_longitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
    )
    
    # Package Details
    package_type = models.CharField(
        max_length=20,
        choices=PackageType.choices
    )
    weight = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.01'))]
    )
    length = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(Decimal('0.01'))]
    )
    width = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(Decimal('0.01'))]
    )
    height = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(Decimal('0.01'))]
    )
    package_description = models.TextField(blank=True)
    
    # Service Type
    service_type = models.CharField(
        max_length=20,
        choices=ServiceType.choices
    )
    estimated_delivery_hours = models.IntegerField(default=48)
    
    # Price
    total_price = models.DecimalField(max_digits=10, decimal_places=2)
    
    # Payment
    payment_method = models.CharField(
        max_length=20,
        choices=PaymentMethod.choices
    )
    payment_status = models.CharField(
        max_length=20,
        choices=PaymentStatus.choices,
        default=PaymentStatus.PENDING
    )

    # Courier
    courier_provider = models.ForeignKey(
        'accounts.CourierProvider',
        on_delete=models.PROTECT,
        related_name='orders'
    )
    
    # Order Status
    status = models.CharField(
        max_length=30,
        choices=OrderStatus.choices,
        default=OrderStatus.PENDING
    )
    
    # notes
    cancellation_reason = models.TextField(blank=True)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    confirmed_at = models.DateTimeField(null=True, blank=True)
    picked_up_at = models.DateTimeField(null=True, blank=True)
    delivered_at = models.DateTimeField(null=True, blank=True)
    cancelled_at = models.DateTimeField(null=True, blank=True)
    
    # Created by (for manual orders - tracks which staff member created the order)
    created_by = models.ForeignKey(
        'accounts.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_orders',
    )
    
    class Meta:
        db_table = 'orders'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['status', 'created_at']),
            models.Index(fields=['courier_provider', 'status']),
            models.Index(fields=['order_number']),
        ]

    def __str__(self):
        return f"Order {self.order_number} - {self.get_status_display()}"

    def save(self, *args, **kwargs):
        if not self.order_number:
            self.order_number = self.generate_order_number()
        super().save(*args, **kwargs)
    
    @staticmethod
    def generate_order_number():
        """Generate unique 12-digit order number: YYYYMMDD + 5 random digits"""
        import random
        today = timezone.now().strftime('%Y%m%d')
        random_digits = str(random.randint(10000, 99999))
        return f"{today}{random_digits}"

    @property
    def is_online_order(self):
        return self.order_type == self.OrderType.ONLINE

    @property
    def is_paid(self):
        return self.payment_status == self.PaymentStatus.PAID


class OrderTracking(models.Model):
    """
    Order status tracking history
    Records every status change with timestamp and location
    """
    order = models.ForeignKey(
        Order,
        on_delete=models.CASCADE,
        related_name='tracking_history'
    )
    location_city = models.CharField(max_length=50)
    status = models.CharField(max_length=30, choices=Order.OrderStatus.choices)
    remarks = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta: 
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['order', 'created_at']),
            models.Index(fields=['location_city']),
        ]

    def __str__(self):
        return f"{self.order.order_number} - {self.status} at {self.created_at}"


class TransportBucket(models.Model):
    """
    Union Bucket/Manifest for grouping orders on same route.
    """
    # Bucket Identification
    bucket_number = models.CharField(
        max_length=50,
        unique=True,
        editable=False,
        db_index=True,
        help_text=_('Unique bucket tracking code for QR scanning')
    )
    
    # Route Information - Multi-stop support via BucketStop model
    origin_city = models.CharField(
        max_length=100,
        help_text=_('Starting city for this bucket route')
    )
    origin_state = models.CharField(max_length=100)
    
    # Courier Provider
    courier_provider = models.ForeignKey(
        'accounts.CourierProvider',
        on_delete=models.PROTECT,
        related_name='transport_buckets'
    )
    
    # Metadata
    created_by = models.ForeignKey(
        'accounts.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_buckets'
    )
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    closed_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['courier_provider', 'created_at']),
            models.Index(fields=['origin_city', 'origin_state', 'created_at']),
        ]
    
    def __str__(self):
        return f"Bucket {self.bucket_number} from {self.origin_city}"
    
    def save(self, *args, **kwargs):
        if not self.bucket_number:
            self.bucket_number = self.generate_bucket_number()
        super().save(*args, **kwargs)
    
    @staticmethod
    def generate_bucket_number():
        """Generate unique 8-digit bucket number: MMDD + 4 random digits"""
        today = timezone.now().strftime('%m%d')
        random_digits = str(random.randint(1000, 9999))
        return f"{random_digits}{today}"
    
    @property
    def order_count(self):
        """Get number of orders currently in this bucket"""
        return self.bucket_orders.count()


class BucketStop(models.Model):
    """
    Defines multi-stop route for a bucket.
    """
    bucket = models.ForeignKey(
        TransportBucket,
        on_delete=models.CASCADE,
        related_name="stops"
    )
    city = models.CharField(
        max_length=100,
        help_text=_('City at this stop')
    )
    state = models.CharField(
        max_length=100,
        help_text=_('State of this stop')
    )
    stop_order = models.PositiveIntegerField(
        help_text=_('Sequence: 1=first stop, 2=second stop, etc.')
    )
    
    class Meta:
        ordering = ['bucket', 'stop_order']
        indexes = [
            models.Index(fields=['bucket', 'stop_order']),
            models.Index(fields=['city', 'state']),
        ]
    
    def __str__(self):
        return f"{self.bucket.bucket_number} - Stop {self.stop_order}: {self.city}"
    
    @property
    def orders_for_this_stop(self):
        """Get orders that should be unloaded at this city"""
        return self.bucket.bucket_orders.filter(
            order__receiver_city__iexact=self.city
        )



class BucketOrder(models.Model):
    bucket = models.ForeignKey(TransportBucket, on_delete=models.CASCADE, related_name='bucket_orders')
    order = models.ForeignKey('Order', on_delete=models.CASCADE, related_name='bucket_links')
    added_at = models.DateTimeField(auto_now_add=True)
    added_by = models.ForeignKey(
        'accounts.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='loaded_orders'
    )

    class Meta:
        unique_together = ('bucket', 'order')
        indexes = [
            models.Index(fields=['bucket']),
            models.Index(fields=['order']),
        ]

    def __str__(self):
        return f"{self.order.order_number} in {self.bucket.bucket_number}"




class BucketTracking(models.Model):
    """ 
    Transport Bucket status tracking with explicit action types for different journey stages.
    """
    class ScanAction(models.TextChoices):
        DEPARTED_ORIGIN = 'departed_origin', _('Departed from Origin Hub')
        ARRIVED_TRANSIT = 'arrived_transit', _('Arrived at Transit Hub')
        DEPARTED_TRANSIT = 'departed_transit', _('Departed from Transit Hub')
        ARRIVED_DESTINATION = 'arrived_destination', _('Arrived at Destination Hub')
        PARTIAL_UNLOAD = 'partial_unload', _('Partial Unload at Stop')
    
    bucket = models.ForeignKey(
        TransportBucket,
        on_delete=models.CASCADE,
        related_name='tracking_history'
    )
    action = models.CharField(
        max_length=20,
        choices=ScanAction.choices
    )
    location_city = models.CharField(
        max_length=100,
        help_text=_('City where scan occurred')
    )
    bucket_stop = models.ForeignKey(
        BucketStop,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='tracking_events',
        help_text=_('Related bucket stop if applicable')
    )
    scanned_by = models.ForeignKey(
        'accounts.User',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='bucket_scans'
    )
    orders_updated_count = models.IntegerField(
        default=0,
        help_text=_('Number of orders updated by this scan')
    )
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['bucket', 'created_at']),
            models.Index(fields=['location_city', 'created_at']),
        ]
    
    def __str__(self):
        return f"{self.bucket.bucket_number} - {self.get_action_display()} at {self.location_city}"