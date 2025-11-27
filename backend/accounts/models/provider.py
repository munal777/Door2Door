from django.db import models
from django.utils.translation import gettext_lazy as _

from .user import User


class CourierProvider(models.Model):
    """
    Courier Company (SaaS Client) Model.
    
    Represents a courier/logistics company that uses our platform as a SaaS solution.
    Each courier company is a separate tenant in our multi-tenant system with:
    - Their own staff members (admins and operations)
    - Their own fleet of riders
    - Their own orders and business operations
    
    Registration Flow:
    1. Company registers and submits required government documents
    2. Documents go through verification by System Admin
    3. Once approved, company can start operations (add staff, riders, etc.)
    """

    class VerificationStatus(models.TextChoices):
        """Company verification status"""
        PENDING = "pending", _("Pending Verification")
        APPROVED = "approved", _("Approved")
        REJECTED = "rejected", _("Rejected")
        SUSPENDED = "suspended", _("Suspended")

    # Company Identity
    name = models.CharField(
        max_length=255,
        help_text=_("Legal company name")
    )
    company_email = models.EmailField(
        unique=True,
        help_text=_("Official company contact email")
    )
    company_phone = models.CharField(
        max_length=15,
        help_text=_("Official company contact phone")
    )
    
    # Legal & Registration Information
    registration_number = models.CharField(
        max_length=100,
        unique=True,
        db_index=True,
        help_text=_("Government company registration number")
    )
    pan_vat_number = models.CharField(
        max_length=50,
        blank=True,
        help_text=_("PAN/VAT tax identification number")
    )
    
    # Company Address
    address_line = models.TextField(
        help_text=_("Street address of company headquarters")
    )
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100)
    postal_code = models.CharField(max_length=10)
    country = models.CharField(
        max_length=100,
        default="Nepal",
        help_text=_("Country of operation")
    )
    
    # Verification & Approval Status
    status = models.CharField(
        max_length=20,
        choices=VerificationStatus.choices,
        default=VerificationStatus.PENDING,
        db_index=True,
        help_text=_("Current verification/operational status")
    )
    verified_at = models.DateTimeField(
        blank=True,
        null=True,
        help_text=_("Timestamp when company was approved")
    )
    verified_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='verified_companies',
        limit_choices_to={'user_type': User.UserType.SYSTEM_ADMIN},
        help_text=_("System Admin who verified this company")
    )
    rejection_reason = models.TextField(
        blank=True,
        help_text=_("Reason for rejection (if applicable)")
    )
    
    # Operational Settings
    is_active = models.BooleanField(
        default=True,
        help_text=_("Whether company can perform operations")
    )
    
    # Business Configuration
    commission_rate = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=0.00,
        help_text=_("Platform commission percentage (e.g., 5.00 for 5%)")
    )
    max_riders = models.PositiveIntegerField(
        default=50,
        help_text=_("Maximum number of riders allowed (subscription tier limit)")
    )
    
    # Metadata
    logo = models.ImageField(
        upload_to='company_logos/',
        blank=True,
        null=True,
        help_text=_("Company logo")
    )
    website = models.URLField(
        blank=True,
        help_text=_("Company website URL")
    )
    description = models.TextField(
        blank=True,
        help_text=_("Company description")
    )
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = _("Courier Provider")
        verbose_name_plural = _("Courier Providers")
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['registration_number']),
            models.Index(fields=['status']),
        ]

    def __str__(self):
        return self.name

    @property
    def is_verified(self):
        """Check if company is approved and verified"""
        return self.status == self.VerificationStatus.APPROVED

    @property
    def can_operate(self):
        """Check if company can perform business operations"""
        return self.is_active and self.is_verified

    def get_active_riders_count(self):
        """Get count of active riders under this company"""
        return self.riders.filter(status='approved', user__is_active=True).count()

    def can_add_rider(self):
        """Check if company can add more riders based on subscription limit"""
        return self.get_active_riders_count() < self.max_riders


class CourierStaff(models.Model):
    """
    Staff Members of Courier Company.
    
    Represents employees/staff of a courier company who manage operations.
    Two main roles:
    - ADMIN: Full access to all company operations and settings
    - OPERATIONS: Limited access based on specific permissions
    
    Each staff member is linked to exactly one courier company and has role-based
    permissions to manage different aspects of the business.
    """

    class StaffRole(models.TextChoices):
        """Staff role types"""
        ADMIN = "admin", _("Admin")
        OPERATIONS = "operations", _("Operations Staff")

    # Core Relationships
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='courier_staff_profile',
        help_text=_("User account for this staff member")
    )
    company = models.ForeignKey(
        CourierProvider,
        on_delete=models.CASCADE,
        related_name='staff_members',
        help_text=_("Courier company this staff belongs to")
    )
    
    # Role & Permissions
    role = models.CharField(
        max_length=20,
        choices=StaffRole.choices,
        default=StaffRole.OPERATIONS,
        help_text=_("Staff role determining access level")
    )
    
    # Granular Permissions (for Operations staff)
    can_manage_riders = models.BooleanField(
        default=False,
        help_text=_("Permission to add/edit/remove riders")
    )
    can_manage_orders = models.BooleanField(
        default=True,
        help_text=_("Permission to view and manage orders")
    )
    can_view_analytics = models.BooleanField(
        default=True,
        help_text=_("Permission to view analytics and reports")
    )
    can_manage_billing = models.BooleanField(
        default=False,
        help_text=_("Permission to view billing and financial reports")
    )
    can_manage_settings = models.BooleanField(
        default=False,
        help_text=_("Permission to modify company settings")
    )
    
    # Status
    is_active = models.BooleanField(
        default=True,
        help_text=_("Whether staff member is active")
    )
    
    # Metadata
    designation = models.CharField(
        max_length=100,
        blank=True,
        help_text=_("Job title/designation")
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = _("Courier Staff")
        verbose_name_plural = _("Courier Staff")
        unique_together = [('user', 'company')]
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['company', 'role']),
        ]

    def __str__(self):
        return f"{self.user.full_name} ({self.get_role_display()}) - {self.company.name}"

    @property
    def is_admin(self):
        """Check if staff member is an admin"""
        return self.role == self.StaffRole.ADMIN

    def has_permission(self, permission):
        """
        Check if staff has a specific permission.
        
        Args:
            permission: Permission name (e.g., 'manage_riders', 'manage_orders')
            
        Returns:
            Boolean indicating if staff has the permission
        """
        # Admins have all permissions
        if self.is_admin:
            return True
        
        # Check specific permission
        permission_map = {
            'manage_riders': self.can_manage_riders,
            'manage_orders': self.can_manage_orders,
            'view_analytics': self.can_view_analytics,
            'manage_billing': self.can_manage_billing,
            'manage_settings': self.can_manage_settings,
        }
        
        return permission_map.get(permission, False)