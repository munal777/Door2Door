from rest_framework import serializers
from django.db import transaction
from django.contrib.auth import get_user_model
from django.utils.crypto import get_random_string
from django.core.mail import send_mail
from django.conf import settings
from django.contrib.contenttypes.models import ContentType

from accounts.models.provider import CourierProvider
from accounts.models.document import DocumentVerification

User = get_user_model()


class DocumentUploadSerializer(serializers.Serializer):
    """Serializer for individual document upload during courier registration"""
    document_type = serializers.ChoiceField(choices=DocumentVerification.DocumentType.choices)
    document_number = serializers.CharField(max_length=100, required=False, allow_blank=True)
    uploaded_file = serializers.FileField()

    def validate_document_type(self, value):
        """Ensure only company-related documents are accepted"""
        company_doc_types = [
            DocumentVerification.DocumentType.COMPANY_PAN_VAT,
            DocumentVerification.DocumentType.COMPANY_REGISTRATION,
            DocumentVerification.DocumentType.COMPANY_BUSINESS_LICENSE,
            DocumentVerification.DocumentType.COMPANY_TAX_CLEARANCE,
        ]
        
        if value not in company_doc_types:
            raise serializers.ValidationError(
                "Invalid document type for courier provider registration. "
                "Only company documents are allowed."
            )
        return value

    def validate_uploaded_file(self, value):
        """Validate file size and type"""
        # Maximum file size: 5MB
        max_size = 5 * 1024 * 1024
        if value.size > max_size:
            raise serializers.ValidationError("File size cannot exceed 5MB.")
        
        # Allowed file types
        allowed_types = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg']
        if value.content_type not in allowed_types:
            raise serializers.ValidationError(
                "Only PDF, JPEG, and PNG files are allowed."
            )
        
        return value


class CourierProviderRegistrationSerializer(serializers.ModelSerializer):
    """
    Comprehensive serializer for courier provider registration with documents.
    
    Features:
    - Validates company information
    - Accepts multiple document uploads
    - Sets initial status to PENDING
    - Creates document verification records
    
    Flow:
    1. Courier registers with company details + documents
    2. Status set to 'UNDER_REVIEW'
    3. Admin reviews and approves
    4. Backend creates user account and emails credentials
    """
    
    documents = DocumentUploadSerializer(many=True, write_only=True)
    
    class Meta:
        model = CourierProvider
        fields = [
            'id',
            'name',
            'company_email',
            'company_phone',
            'registration_number',
            'pan_vat_number',
            'address_line',
            'city',
            'state',
            'postal_code',
            'country',
            'documents',
            'operational_status',
            'created_at',
        ]
        read_only_fields = ['id', 'operational_status', 'created_at']

    def validate_documents(self, value):
        """Ensure required documents are provided"""
        if not value:
            raise serializers.ValidationError("At least one document is required.")
        
        # Check for required documents
        required_doc_types = [
            DocumentVerification.DocumentType.COMPANY_REGISTRATION,
            DocumentVerification.DocumentType.COMPANY_PAN_VAT,
        ]
        
        uploaded_types = [doc['document_type'] for doc in value]
        
        for required_type in required_doc_types:
            if required_type not in uploaded_types:
                raise serializers.ValidationError(
                    f"Required document '{required_type}' is missing. "
                    "Company Registration and PAN/VAT documents are mandatory."
                )
        
        return value

    def validate_company_email(self, value):
        """Ensure company email is unique"""
        if CourierProvider.objects.filter(company_email=value).exists():
            raise serializers.ValidationError(
                "A courier provider with this email already exists."
            )
        return value

    def validate_registration_number(self, value):
        """Ensure registration number is unique"""
        if CourierProvider.objects.filter(registration_number=value).exists():
            raise serializers.ValidationError(
                "A courier provider with this registration number already exists."
            )
        return value

    @transaction.atomic
    def create(self, validated_data):
        """
        Create courier provider with documents.
        Status automatically set to UNDER_REVIEW (pending admin approval).
        """
        # Extract documents data
        documents_data = validated_data.pop('documents')
        
        # Set initial status to UNDER_REVIEW
        validated_data['operational_status'] = CourierProvider.OperationalStatus.UNDER_REVIEW
        
        # Create courier provider instance
        courier_provider = CourierProvider.objects.create(**validated_data)
        
        # Get ContentType for CourierProvider
        content_type = ContentType.objects.get_for_model(CourierProvider)
        
        # Create document verification records
        for doc_data in documents_data:
            DocumentVerification.objects.create(
                content_type=content_type,
                object_id=courier_provider.id,
                document_type=doc_data['document_type'],
                document_number=doc_data.get('document_number', ''),
                uploaded_file=doc_data['uploaded_file'],
                status=DocumentVerification.VerificationStatus.PENDING
            )
        
        return courier_provider


class CourierProviderApprovalSerializer(serializers.Serializer):
    """
    Serializer for admin to approve/reject courier provider registration.
    
    When approved:
    - Creates admin user account for the courier
    - Generates secure password
    - Sends credentials via email
    - Updates operational status to ACTIVE
    """
    
    action = serializers.ChoiceField(choices=['approve', 'reject'])
    rejection_reason = serializers.CharField(required=False, allow_blank=True)
    
    def validate(self, data):
        """Ensure rejection reason is provided when rejecting"""
        if data['action'] == 'reject' and not data.get('rejection_reason'):
            raise serializers.ValidationError({
                'rejection_reason': 'Rejection reason is required when rejecting.'
            })
        return data

    @transaction.atomic
    def approve_provider(self, courier_provider, admin_user):
        """
        Approve courier provider:
        1. Update all documents to APPROVED
        2. Set operational status to ACTIVE
        3. Create admin user account
        4. Send credentials via email
        """
        # Update all pending documents to approved
        courier_provider.documents.filter(
            status=DocumentVerification.VerificationStatus.PENDING
        ).update(
            status=DocumentVerification.VerificationStatus.APPROVED,
            verified_by=admin_user,
            verified_at=timezone.now()
        )
        
        # Update operational status
        courier_provider.operational_status = CourierProvider.OperationalStatus.ACTIVE
        courier_provider.save()
        
        # Create admin user account for courier
        password = get_random_string(12)  # Generate secure random password
        
        courier_admin = User.objects.create_user(
            email=courier_provider.company_email,
            password=password,
            first_name=courier_provider.name,
            last_name='Admin',
            phone_number=courier_provider.company_phone,
            user_type=User.UserType.COURIER_COMPANY_ADMIN,
            is_active=True,
            is_verified=True
        )
        
        # Send credentials via email
        self._send_approval_email(courier_provider, courier_admin.email, password)
        
        return {
            'courier_provider': courier_provider,
            'admin_user': courier_admin,
            'message': 'Courier provider approved successfully. Credentials sent via email.'
        }

    @transaction.atomic
    def reject_provider(self, courier_provider, admin_user, rejection_reason):
        """
        Reject courier provider:
        1. Update all documents to REJECTED
        2. Set operational status to SUSPENDED
        3. Send rejection notification
        """
        from django.utils import timezone
        
        # Update all pending documents to rejected
        courier_provider.documents.filter(
            status=DocumentVerification.VerificationStatus.PENDING
        ).update(
            status=DocumentVerification.VerificationStatus.REJECTED,
            verified_by=admin_user,
            verified_at=timezone.now(),
            rejection_reason=rejection_reason
        )
        
        # Update operational status
        courier_provider.operational_status = CourierProvider.OperationalStatus.SUSPENDED
        courier_provider.save()
        
        # Send rejection email
        self._send_rejection_email(courier_provider, rejection_reason)
        
        return {
            'courier_provider': courier_provider,
            'message': 'Courier provider registration rejected. Notification sent.'
        }

    def _send_approval_email(self, courier_provider, email, password):
        """Send approval email with login credentials"""
        subject = f"Welcome to Door2Door - Your Account is Approved!"
        message = f"""
Dear {courier_provider.name},

Congratulations! Your courier provider registration has been approved by our admin team.

Your account is now active and ready to operate. Below are your login credentials:

Email: {email}
Temporary Password: {password}

Please log in to your account and change your password immediately for security purposes.

You can now:
- Add staff members and operations team
- Register riders for deliveries
- Start managing orders

Login URL: {getattr(settings, 'FRONTEND_URL', 'http://localhost:3000')}/login

If you have any questions, please don't hesitate to contact our support team.

Best regards,
Door2Door Team
        """
        
        send_mail(
            subject=subject,
            message=message,
            from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@door2door.com'),
            recipient_list=[email],
            fail_silently=False,
        )

    def _send_rejection_email(self, courier_provider, rejection_reason):
        """Send rejection notification email"""
        subject = "Door2Door - Registration Update Required"
        message = f"""
Dear {courier_provider.name},

Thank you for your interest in Door2Door platform.

After reviewing your registration documents, we need some additional information or corrections:

Reason for Review:
{rejection_reason}

Please review the feedback above and resubmit your application with the corrected documents.

If you have any questions, please contact our support team.

Best regards,
Door2Door Team
        """
        
        send_mail(
            subject=subject,
            message=message,
            from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@door2door.com'),
            recipient_list=[courier_provider.company_email],
            fail_silently=False,
        )


class CourierProviderDetailSerializer(serializers.ModelSerializer):
    """Detailed serializer for courier provider with document information"""
    
    documents = serializers.SerializerMethodField()
    is_verified = serializers.ReadOnlyField()
    total_riders = serializers.SerializerMethodField()
    
    class Meta:
        model = CourierProvider
        fields = [
            'id',
            'name',
            'company_email',
            'company_phone',
            'registration_number',
            'pan_vat_number',
            'address_line',
            'city',
            'state',
            'postal_code',
            'country',
            'operational_status',
            'is_active',
            'is_verified',
            'max_riders',
            'total_riders',
            'documents',
            'created_at',
            'updated_at',
        ]
    
    def get_documents(self, obj):
        """Get all documents with their verification status"""
        documents = obj.documents.all()
        return [{
            'id': doc.id,
            'document_type': doc.document_type,
            'document_number': doc.document_number,
            'status': doc.status,
            'uploaded_at': doc.uploaded_at,
            'verified_at': doc.verified_at,
            'rejection_reason': doc.rejection_reason if doc.status == 'rejected' else None,
        } for doc in documents]
    
    def get_total_riders(self, obj):
        """Get total number of riders associated with this provider"""
        return obj.riders.count() if hasattr(obj, 'riders') else 0
