from django.db import models
from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin
from django.utils.translation import gettext_lazy as _

from .managers import UserManager


class User(AbstractBaseUser, PermissionsMixin):
    """
    Custom User model for Door2Door platform.
    
    This is the base authentication model for all user types in the system.
    Actual profiles (Consumer, Rider, CourierStaff) are stored in separate models
    linked via OneToOneField for better data organization and query optimization.
    
    User Types:
    - CONSUMER: Regular app users who request parcel delivery services
    - COURIER_COMPANY_ADMIN: Primary admin account for a courier company (SaaS client)
    - COURIER_OPERATIONS: Operations staff with limited role-based permissions
    - RIDER: Delivery personnel registered under a courier company
    - SYSTEM_ADMIN: Platform administrator who manages approvals and system settings
    """

    class UserType(models.TextChoices):
        """User role types in the platform"""
        CONSUMER = "consumer", _("Consumer")
        COURIER_COMPANY_ADMIN = "courier_company_admin", _("Courier Company Admin")
        COURIER_OPERATIONS = "courier_operations", _("Courier Operations Staff")
        RIDER = "rider", _("Rider")
        SYSTEM_ADMIN = "system_admin", _("System Admin")

    # Authentication & Identity
    email = models.EmailField(
        unique=True,
        verbose_name=_("Email Address"),
        help_text=_("Primary email for authentication")
    )
    first_name = models.CharField(max_length=50, blank=True)
    last_name = models.CharField(max_length=50, blank=True)
    phone_number = models.CharField(
        max_length=15,
        blank=True,
        help_text=_("Contact phone number with country code")
    )

    # Role & Type
    user_type = models.CharField(
        max_length=30,
        choices=UserType.choices,
        default=UserType.CONSUMER,
        db_index=True,  # Indexed for performance on user type queries
        help_text=_("Type of user account")
    )

    # Status Flags
    is_active = models.BooleanField(
        default=True,
        help_text=_("Designates whether this user account is active")
    )
    is_verified = models.BooleanField(
        default=False,
        help_text=_("Designates whether user has verified their email")
    )
    is_staff = models.BooleanField(
        default=False,
        help_text=_("Designates whether user can access admin site")
    )

    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    last_login = models.DateTimeField(blank=True, null=True)

    objects = UserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = []

    class Meta:
        verbose_name = _("User")
        verbose_name_plural = _("Users")
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['email']),
            models.Index(fields=['user_type']),
        ]

    def __str__(self):
        return f"{self.email} ({self.get_user_type_display()})"

    @property
    def full_name(self):
        """Returns the full name of the user"""
        return f"{self.first_name} {self.last_name}".strip() or self.email

    @property
    def is_courier_staff(self):
        """Check if user is any type of courier staff (admin or operations)"""
        return self.user_type in [
            self.UserType.COURIER_COMPANY_ADMIN,
            self.UserType.COURIER_OPERATIONS
        ]