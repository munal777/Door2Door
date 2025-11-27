from django.db import models
from .user import User
from django.utils.translation import gettext_lazy as _

class Address(models.Model):
    """Saved addresses for users"""
    
    class ADDRESS_TYPES(models.TextChoices):
        HOME = "home", _("Home")
        WORK = "work", _("Work")
        OTHER = "other", _("Other")
    
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='addresses')
    label = models.CharField(max_length=50, choices=ADDRESS_TYPES.choices, default=ADDRESS_TYPES.OTHER)
    custom_label = models.CharField(max_length=100, blank=True)
    
    address_line = models.TextField()
    landmark = models.CharField(max_length=255, blank=True)
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100)
    postal_code = models.CharField(max_length=10)
    
    latitude = models.DecimalField(max_digits=9, decimal_places=6)
    longitude = models.DecimalField(max_digits=9, decimal_places=6)
    
    is_default = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)