from django.db import models
from django.utils.translation import gettext_lazy as _

from .user import User


class Address(models.Model):
    """
    Saved Addresses for Users (primarily Consumers).
    
    Stores delivery addresses for users. Consumers can save multiple addresses
    (home, work, etc.) for quick selection when placing orders.
    
    Features:
    - Multiple address types (home, work, other)
    - GPS coordinates for precise location
    - Default address marking
    - Custom labels for personalization
    """
    
    class AddressType(models.TextChoices):
        """Predefined address types"""
        HOME = "home", _("Home")
        WORK = "work", _("Work")
        OTHER = "other", _("Other")
    
    # Relationship
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='addresses',
        help_text=_("User who owns this address")
    )
    
    # Address Type & Label
    label = models.CharField(
        max_length=50,
        choices=AddressType.choices,
        default=AddressType.OTHER,
        help_text=_("Address category")
    )
    custom_label = models.CharField(
        max_length=100,
        blank=True,
        help_text=_("Custom address label (e.g., 'Aunt's House', 'Office Branch')")
    )
    
    # Address Details
    address_line = models.TextField(
        help_text=_("Street address, building name, floor, etc.")
    )
    landmark = models.CharField(
        max_length=255,
        blank=True,
        help_text=_("Nearby landmark for easier location")
    )
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100)
    postal_code = models.CharField(max_length=10)
    
    # GPS Coordinates
    latitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        help_text=_("GPS latitude for precise location")
    )
    longitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        help_text=_("GPS longitude for precise location")
    )
    
    # Settings
    is_default = models.BooleanField(
        default=False,
        help_text=_("Mark as default address for quick access")
    )
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = _("Address")
        verbose_name_plural = _("Addresses")
        ordering = ['-is_default', '-created_at']
        indexes = [
            models.Index(fields=['user', 'is_default']),
        ]

    def __str__(self):
        label = self.custom_label or self.get_label_display()
        return f"{self.user.email} - {label}"

    def save(self, *args, **kwargs):
        """
        Override save to ensure only one default address per user.
        """
        if self.is_default:
            # Set all other addresses of this user to non-default
            Address.objects.filter(user=self.user, is_default=True).exclude(pk=self.pk).update(is_default=False)
        super().save(*args, **kwargs)

    @property
    def display_name(self):
        """Get display name for the address"""
        return self.custom_label or self.get_label_display()

    @property
    def full_address(self):
        """Get formatted full address"""
        parts = [
            self.address_line,
            self.landmark,
            self.city,
            self.state,
            self.postal_code
        ]
        return ", ".join(filter(None, parts))