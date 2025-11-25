from django.db import models
from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin
from django.utils.translation import gettext_lazy as _

from .managers import UserManager

class User(AbstractBaseUser, PermissionsMixin):

    class USER_TYPE(models.TextChoices):
        CONSUMER = "consumer", _("Consumer")
        COURIER = "courier", _("Courier")
        PROVIDER_STAFF = "provider_staff", _("Provider Staff")
        RIDER = "rider", _("Rider")
        SUPERADMIN = "superadmin", _("SuperAdmin")
        ADMIN = "admin", _("Admin")

    email = models.EmailField(unique=True)
    first_name = models.CharField(max_length=30, blank=True)
    last_name = models.CharField(max_length=30, blank=True)
    phone_number = models.CharField(max_length=15, blank=True, null=True)

    user_type = models.CharField(
        max_length=20,
        choices=USER_TYPE.choices,
        default=USER_TYPE.CONSUMER
    )

    is_active =  models.BooleanField(default=True)
    is_verified = models.BooleanField(default=False)
    is_staff = models.BooleanField(default=False)
    is_admin = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = UserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = []

    def __str__(self):
        return f"{self.email} ({self.get_user_type_display()})"