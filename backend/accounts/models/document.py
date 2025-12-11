from django.db import models
from django.contrib.contenttypes.fields import GenericForeignKey
from django.contrib.contenttypes.models import ContentType
from django.utils.translation import gettext_lazy as _
from django.conf import settings


class DocumentVerification(models.Model):
    """
    Generic document verification model for storing and tracking documents 
    submitted by courier companies and riders.
    
    This model handles the approval workflow for all government-mandated documents
    required during registration. Documents are reviewed and approved/rejected by
    System Admins.
    
    Use Cases:
    - Courier company registration documents (PAN/VAT, business license, etc.)
    - Rider documents (driving license, ID proof, vehicle registration, etc.)
    """

    class DocumentType(models.TextChoices):
        """Types of documents that can be uploaded"""
        # Courier Company Documents
        COMPANY_PAN_VAT = "company_pan_vat", _("Company PAN/VAT Number")
        COMPANY_REGISTRATION = "company_registration", _("Company Registration Certificate")
        COMPANY_BUSINESS_LICENSE = "company_business_license", _("Business License")
        COMPANY_TAX_CLEARANCE = "company_tax_clearance", _("Tax Clearance Certificate")
        
        # Rider Documents
        RIDER_DRIVING_LICENSE = "rider_driving_license", _("Driving License")
        RIDER_ID_PROOF = "rider_id_proof", _("National ID/Citizenship")
        RIDER_VEHICLE_REGISTRATION = "rider_vehicle_registration", _("Vehicle Registration")
        RIDER_VEHICLE_INSURANCE = "rider_vehicle_insurance", _("Vehicle Insurance")
        RIDER_PHOTO = "rider_photo", _("Profile Photo")
        
        # Generic
        OTHER = "other", _("Other Document")

    class VerificationStatus(models.TextChoices):
        """Document verification status"""
        PENDING = "pending", _("Pending Review")
        APPROVED = "approved", _("Approved")
        REJECTED = "rejected", _("Rejected")
        EXPIRED = "expired", _("Expired")

    # Document Information
    document_type = models.CharField(
        max_length=50,
        choices=DocumentType.choices,
        db_index=True,
        help_text=_("Type of document uploaded")
    )
    document_number = models.CharField(
        max_length=100,
        blank=True,
        help_text=_("Document identification number (e.g., license number, registration number)")
    )
    uploaded_file = models.FileField(
        upload_to='documents/%Y/%m/%d/',
        help_text=_("Uploaded document file (PDF, JPG, PNG)")
    )
    
    # Generic Foreign Key (Proper way to link to different models)
    # This uses Django's ContentTypes framework to avoid ID conflicts
    content_type = models.ForeignKey(
        ContentType,
        on_delete=models.CASCADE,
        limit_choices_to={'model__in': ('courierprovider', 'rider')},
        help_text=_("Type of entity (CourierProvider or Rider)")
    )
    object_id = models.PositiveIntegerField(
        help_text=_("ID of the associated entity")
    )
    content_object = GenericForeignKey('content_type', 'object_id')
    
    # Verification Workflow
    status = models.CharField(
        max_length=20,
        choices=VerificationStatus.choices,
        default=VerificationStatus.PENDING,
        db_index=True,
        help_text=_("Current verification status")
    )
    
    # Verification Details
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='verified_documents',
        limit_choices_to={'user_type': 'system_admin'},
        help_text=_("System Admin who verified this document")
    )
    verified_at = models.DateTimeField(
        blank=True,
        null=True,
        help_text=_("Timestamp when document was verified")
    )
    rejection_reason = models.TextField(
        blank=True,
        help_text=_("Reason for rejection (if applicable)")
    )
    
    # Expiry Information (for documents like licenses)
    issue_date = models.DateField(
        blank=True,
        null=True,
        help_text=_("Document issue date")
    )
    expiry_date = models.DateField(
        blank=True,
        null=True,
        help_text=_("Document expiry date (if applicable)")
    )
    
    # Metadata
    notes = models.TextField(
        blank=True,
        help_text=_("Internal notes about this document")
    )
    uploaded_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = _("Document Verification")
        verbose_name_plural = _("Document Verifications")
        ordering = ['-uploaded_at']
        indexes = [
            models.Index(fields=['content_type', 'object_id']),
            models.Index(fields=['status']),
            models.Index(fields=['document_type']),
        ]

    def __str__(self):
        return f"{self.get_document_type_display()} - {self.get_status_display()}"

    def approve(self, admin_user):
        """
        Approve the document.
        
        Args:
            admin_user: The System Admin user approving the document
        """
        self.status = self.VerificationStatus.APPROVED
        self.verified_by = admin_user
        self.verified_at = models.functions.Now()
        self.save(update_fields=['status', 'verified_by', 'verified_at', 'updated_at'])

    def reject(self, admin_user, reason):
        """
        Reject the document with a reason.
        
        Args:
            admin_user: The System Admin user rejecting the document
            reason: Explanation for rejection
        """
        self.status = self.VerificationStatus.REJECTED
        self.verified_by = admin_user
        self.verified_at = models.functions.Now()
        self.rejection_reason = reason
        self.save(update_fields=['status', 'verified_by', 'verified_at', 'rejection_reason', 'updated_at'])

    @property
    def is_approved(self):
        """Check if document is approved"""
        return self.status == self.VerificationStatus.APPROVED

    @property
    def is_pending(self):
        """Check if document is pending review"""
        return self.status == self.VerificationStatus.PENDING

    @property
    def is_expired(self):
        """Check if document has expired"""
        from django.utils import timezone
        if self.expiry_date:
            return timezone.now().date() > self.expiry_date
        return False
