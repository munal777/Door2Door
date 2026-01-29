from django.db import models
from django.core.validators import MinValueValidator
from django.utils.translation import gettext_lazy as _
from decimal import Decimal
import uuid
from datetime import datetime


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
    weight = models.DecimalField(max_digits=10, decimal_places=2)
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
        """Generate unique request number: REQ-YYYYMMDD-XXXXXX"""
        today = datetime.now().strftime('%Y%m%d')
        unique_id = str(uuid.uuid4().hex[:6]).upper()
        return f"REQ-{today}-{unique_id}"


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
        PICKED_UP = 'picked_up', _('Picked Up')
        IN_TRANSIT = 'in_transit', _('In Transit')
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
    order_number = models.CharField(max_length=50, unique=True, editable=False, db_index=True)
    tracking_code = models.CharField(max_length=50, unique=True, editable=False, db_index=True)
    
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
    package_value = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00'),
        help_text=_('Declared value for insurance')
    )
    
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
        'accounts.CourierStaff',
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
            models.Index(fields=['tracking_code']),
            models.Index(fields=['order_number']),
        ]

    def __str__(self):
        return f"Order {self.order_number} - {self.get_status_display()}"

    def save(self, *args, **kwargs):
        if not self.order_number:
            self.order_number = self.generate_order_number()
        if not self.tracking_code:
            self.tracking_code = self.generate_tracking_code()
        super().save(*args, **kwargs)

    @staticmethod
    def generate_order_number():
        """Generate unique order number: ORD-YYYYMMDD-XXXXXX"""
        today = datetime.now().strftime('%Y%m%d')
        unique_id = str(uuid.uuid4().hex[:6]).upper()
        return f"ORD-{today}-{unique_id}"

    @staticmethod
    def generate_tracking_code():
        """Generate unique tracking code: TRK-XXXXXXXXXXXX"""
        unique_id = str(uuid.uuid4().hex[:12]).upper()
        return f"TRK-{unique_id}"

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
    status = models.CharField(max_length=30)
    description = models.TextField(blank=True)
    location = models.CharField(max_length=200, blank=True)
    latitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True
    )
    longitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True
    )
    updated_by = models.ForeignKey(
        'accounts.CourierStaff',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='tracking_updates',
        help_text=_('Staff member or rider who updated the order status')
    )
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'order_tracking'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['order', 'created_at']),
        ]

    def __str__(self):
        return f"{self.order.order_number} - {self.status} at {self.created_at}"