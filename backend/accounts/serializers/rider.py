from django.db import transaction
from django.contrib.auth import get_user_model
from django.utils import timezone
from django.contrib.contenttypes.models import ContentType

from rest_framework import serializers

from accounts.models.rider import Rider
from accounts.models.provider import CourierProvider
from accounts.models.document import DocumentVerification

User = get_user_model()


class RiderDocumentUploadSerializer(serializers.Serializer):
    """Serializer for individual document upload during rider registration"""
    document_type = serializers.ChoiceField(choices=DocumentVerification.DocumentType.choices)
    document_number = serializers.CharField(max_length=100, required=False, allow_blank=True)
    uploaded_file = serializers.FileField()

    def validate_document_type(self, value):
        """Ensure only rider-related documents are accepted"""
        rider_doc_types = [
            DocumentVerification.DocumentType.DRIVING_LICENSE,
            DocumentVerification.DocumentType.NATIONAL_ID,
            DocumentVerification.DocumentType.VEHICLE_REGISTRATION,
            DocumentVerification.DocumentType.VEHICLE_INSURANCE,
            DocumentVerification.DocumentType.PROFILE_PHOTO,
        ]
        
        if value not in rider_doc_types:
            raise serializers.ValidationError(
                "Invalid document type for rider registration."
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


class RiderRegistrationSerializer(serializers.Serializer):
    """
    Serializer for rider registration with courier company linking.
    Riders must provide a valid registration key from their courier company.
    """
    
    # Courier Registration Key
    registration_key = serializers.CharField(
        max_length=20,
        write_only=True,
        help_text="Registration key provided by your courier company"
    )
    
    # User Account Information
    email = serializers.EmailField()
    password = serializers.CharField(
        write_only=True,
        min_length=8,
        style={'input_type': 'password'}
    )
    password_confirm = serializers.CharField(
        write_only=True,
        min_length=8,
        style={'input_type': 'password'}
    )
    phone_number = serializers.CharField(max_length=15)
    
    # Rider Personal Information
    full_name = serializers.CharField(max_length=255)
    date_of_birth = serializers.DateField(required=False, allow_null=True)
    emergency_contact_name = serializers.CharField(max_length=255, required=False, allow_blank=True)
    emergency_contact_phone = serializers.CharField(max_length=15, required=False, allow_blank=True)
    
    # Identity Documents
    license_number = serializers.CharField(max_length=50)
    id_number = serializers.CharField(max_length=50, required=False, allow_blank=True)
    
    # Vehicle Information
    vehicle_type = serializers.ChoiceField(choices=Rider.VehicleType.choices)
    vehicle_number = serializers.CharField(max_length=50)
    vehicle_model = serializers.CharField(max_length=100, required=False, allow_blank=True)
    vehicle_color = serializers.CharField(max_length=50, required=False, allow_blank=True)
    
    # Documents (Optional - can be uploaded later)
    documents = RiderDocumentUploadSerializer(many=True, required=False)

    def validate_registration_key(self, value):
        """Validate that the registration key exists and belongs to an active courier"""
        try:
            courier = CourierProvider.objects.get(
                rider_registration_key=value,
                is_active=True
            )
            # Check if courier can onboard more riders
            current_riders = courier.riders.count()
            if current_riders >= courier.max_riders:
                raise serializers.ValidationError(
                    "This courier company has reached its maximum rider capacity."
                )
        except CourierProvider.DoesNotExist:
            raise serializers.ValidationError(
                "Invalid registration key. Please check with your courier company."
            )
        return value

    def validate_email(self, value):
        """Check if email is already registered"""
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return value

    def validate_phone_number(self, value):
        """Check if phone number is already registered"""
        if User.objects.filter(phone_number=value).exists():
            raise serializers.ValidationError("A user with this phone number already exists.")
        return value

    def validate_vehicle_number(self, value):
        """Check if vehicle number is already registered"""
        if Rider.objects.filter(vehicle_number=value).exists():
            raise serializers.ValidationError("This vehicle number is already registered.")
        return value

    def validate(self, data):
        """Cross-field validation"""
        # Password confirmation
        if data.get('password') != data.get('password_confirm'):
            raise serializers.ValidationError({
                'password_confirm': "Passwords do not match."
            })
        
        # Age validation (if date_of_birth provided)
        if data.get('date_of_birth'):
            from datetime import date
            age = (date.today() - data['date_of_birth']).days // 365
            if age < 18:
                raise serializers.ValidationError({
                    'date_of_birth': "Rider must be at least 18 years old."
                })
            if age > 70:
                raise serializers.ValidationError({
                    'date_of_birth': "Invalid date of birth."
                })
        
        return data

    @transaction.atomic
    def create(self, validated_data):
        """Create user account and rider profile"""
        
        # Extract data
        registration_key = validated_data.pop('registration_key')
        password_confirm = validated_data.pop('password_confirm')
        documents_data = validated_data.pop('documents', [])
        
        # Get courier company
        courier = CourierProvider.objects.get(
            rider_registration_key=registration_key
        )
        
        # Create user account
        user = User.objects.create_user(
            email=validated_data.pop('email'),
            password=validated_data.pop('password'),
            phone_number=validated_data.pop('phone_number'),
            user_type=User.UserType.RIDER,
            is_active=True,  # Active immediately, but operational_status controls work
        )
        
        # Create rider profile
        rider = Rider.objects.create(
            user=user,
            company=courier,
            **validated_data
        )
        
        # Upload documents if provided
        if documents_data:
            content_type = ContentType.objects.get_for_model(Rider)
            for doc_data in documents_data:
                DocumentVerification.objects.create(
                    content_type=content_type,
                    object_id=rider.id,
                    document_type=doc_data['document_type'],
                    document_number=doc_data.get('document_number', ''),
                    uploaded_file=doc_data['uploaded_file'],
                    uploaded_by=user,
                    status=DocumentVerification.VerificationStatus.PENDING
                )
        
        return rider

    def to_representation(self, instance):
        """Custom response representation"""
        return {
            'id': instance.id,
            'user': {
                'id': instance.user.id,
                'email': instance.user.email,
                'phone_number': instance.user.phone_number,
            },
            'company': {
                'id': instance.company.id,
                'name': instance.company.name,
            },
            'full_name': instance.full_name,
            'operational_status': instance.operational_status,
            'vehicle_type': instance.vehicle_type,
            'vehicle_number': instance.vehicle_number,
            'created_at': instance.created_at,
            'message': 'Rider registration successful. Your account is pending document verification.'
        }


class RiderDetailSerializer(serializers.ModelSerializer):
    """Detailed rider information serializer"""
    
    user_email = serializers.EmailField(source='user.email', read_only=True)
    user_phone = serializers.CharField(source='user.phone_number', read_only=True)
    company_name = serializers.CharField(source='company.name', read_only=True)
    documents_count = serializers.SerializerMethodField()
    
    class Meta:
        model = Rider
        fields = [
            'id', 'user_email', 'user_phone', 'company_name',
            'full_name', 'date_of_birth', 'emergency_contact_name', 'emergency_contact_phone',
            'license_number', 'id_number',
            'vehicle_type', 'vehicle_number', 'vehicle_model', 'vehicle_color',
            'operational_status', 'availability_status',
            'documents_count', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def get_documents_count(self, obj):
        """Get count of submitted documents"""
        return obj.documents.count()
