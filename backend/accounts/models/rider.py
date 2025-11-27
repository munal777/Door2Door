from django.db import models
from django.utils.translation import gettext_lazy as _

from .user import User
from .provider import CourierProvider

class Rider(models.Model):
    """Courier riders/drivers"""
    
    class STATUS_CHOICES(models.TextChoices):
        PENDING = "pending", _("Pending Verification")
        APPROVED = "approved", _("Approved")
        SUSPENDED = "suspended", _("Suspended")
        OFFLINE = "offline", _("Offline")

    class VEHICLE_TYPES(models.TextChoices):
        BIKE = "bike", _("Bike")
        SCOOTER = "scooter", _("Scooter")
        CAR = "car", _("Car")
        VAN = "van", _("Van")
    
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='rider_profile')
    provider = models.ForeignKey(CourierProvider, on_delete=models.CASCADE, related_name='riders')
    
    # Personal Info
    full_name = models.CharField(max_length=255)
    date_of_birth = models.DateField(blank=True, null=True)
    
    # KYC Documents
    license_number = models.CharField(max_length=50)
    license_document = models.FileField(blank=True, null=True)
    id_proof_document = models.FileField(blank=True, null=True)
    photo = models.ImageField(blank=True, null=True)
    
    # Vehicle Info
    vehicle_type = models.CharField(max_length=20, choices=VEHICLE_TYPES.choices)
    vehicle_number = models.CharField(max_length=50)
    vehicle_document = models.FileField(blank=True, null=True)
    
    # Status & Location
    status = models.CharField(max_length=20, choices=STATUS_CHOICES.choices, default=STATUS_CHOICES.PENDING)
    is_available = models.BooleanField(default=False)
    current_latitude = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    current_longitude = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    last_location_update = models.DateTimeField(blank=True, null=True)
    
    # Ratings
    average_rating = models.DecimalField(max_digits=3, decimal_places=2, default=0.00)
    total_ratings = models.IntegerField(default=0)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.full_name} - {self.provider.name}"