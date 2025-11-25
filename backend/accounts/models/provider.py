from django.db import models
from django.utils.translation import gettext_lazy as _

from .user import User

class CourierProvider(models.Model):
    """Courier company/provider"""

    class STATUS_CHOICES(models.TextChoices):
        PENDING = "pending", _("Pending Verification")
        APPROVED = "approved", _("Approved")
        SUSPENDED = "suspended", _("Suspended")
        REJECTED = "rejected", _("Rejected")
    
    name = models.CharField(max_length=255)
    company_email = models.EmailField(unique=True)
    company_phone = models.CharField(max_length=15)
    registration_number = models.CharField(max_length=100, unique=True)
    pan_vat_number = models.CharField(max_length=50, blank=True)
    
    # Address
    address_line = models.TextField()
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100)
    postal_code = models.CharField(max_length=10)
    
    # Verification
    status = models.CharField(max_length=20, choices=STATUS_CHOICES.choices, default=STATUS_CHOICES.PENDING)
    kyc_document = models.URLField(blank=True, null=True)
    verified_at = models.DateTimeField(blank=True, null=True)
    
    # Settings
    is_active = models.BooleanField(default=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name


class ProviderStaff(models.Model):
    """Staff members of courier provider (admins, operations)"""

    class ROLE_CHOICES(models.TextChoices):
        ADMIN = "admin", _("Admin")
        OPERATIONS = "operations", _("Operations")
    
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='provider_staff')
    provider = models.ForeignKey(CourierProvider, on_delete=models.CASCADE, related_name='staff')
    role = models.CharField(max_length=20, choices=ROLE_CHOICES.choices)
    can_manage_riders = models.BooleanField(default=False)
    can_manage_orders = models.BooleanField(default=True)
    can_manage_billing = models.BooleanField(default=False)
    
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'provider')