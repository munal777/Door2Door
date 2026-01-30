from django.utils import timezone
from rest_framework import serializers

from accounts.models.invitation import RiderInvitation
from accounts.models.provider import CourierProvider


class SendRiderInvitationSerializer(serializers.Serializer):
    """
    Serializer for sending rider invitation.
    Provider admin can send invitation to rider via email.
    """
    rider_email = serializers.EmailField(
        help_text="Email address of the rider to invite"
    )

    def validate_rider_email(self, value):
        """Validate rider email"""
        # Check if there's already a pending invitation for this email
        courier_provider = self.context.get('courier_provider')
        
        if not courier_provider:
            raise serializers.ValidationError("Courier provider not found in context.")
        
        # Check for existing pending invitation
        existing_invitation = RiderInvitation.objects.filter(
            courier_provider=courier_provider,
            rider_email=value,
            status=RiderInvitation.InvitationStatus.PENDING,
            expires_at__gt=timezone.now()
        ).first()
        
        if existing_invitation:
            raise serializers.ValidationError(
                f"An active invitation already exists for this email. "
                f"It will expire at {existing_invitation.expires_at.strftime('%Y-%m-%d %H:%M:%S')}."
            )
        
        return value

    def validate(self, data):
        """Cross-field validation"""
        courier_provider = self.context.get('courier_provider')
        
        # Check if courier can onboard more riders
        current_riders = courier_provider.riders.count()
        if current_riders >= courier_provider.max_riders:
            raise serializers.ValidationError(
                "Your company has reached its maximum rider capacity. "
                "Please contact support to increase your rider limit."
            )
        
        return data

    def create(self, validated_data):
        """Create invitation"""
        courier_provider = self.context.get('courier_provider')
        invited_by = self.context.get('invited_by')
        
        invitation = RiderInvitation.objects.create(
            courier_provider=courier_provider,
            rider_email=validated_data['rider_email'],
            invited_by=invited_by
        )
        
        return invitation


class RiderInvitationDetailSerializer(serializers.ModelSerializer):
    """
    Detailed serializer for rider invitation.
    """
    courier_name = serializers.CharField(source='courier_provider.name', read_only=True)
    invited_by_name = serializers.SerializerMethodField()
    time_remaining_hours = serializers.SerializerMethodField()
    is_valid = serializers.SerializerMethodField()

    class Meta:
        model = RiderInvitation
        fields = [
            'id', 'rider_email', 'courier_name', 'invitation_token',
            'status', 'invited_at', 'expires_at', 'accepted_at',
            'invited_by_name', 'time_remaining_hours', 'is_valid',
            'created_at', 'updated_at'
        ]
        read_only_fields = fields

    def get_invited_by_name(self, obj):
        """Get name of the person who sent invitation"""
        if obj.invited_by:
            return f"{obj.invited_by.first_name} {obj.invited_by.last_name}".strip()
        return "System"

    def get_time_remaining_hours(self, obj):
        """Get remaining time in hours"""
        if obj.is_expired:
            return 0
        time_remaining = obj.time_remaining
        return round(time_remaining.total_seconds() / 3600, 2)

    def get_is_valid(self, obj):
        """Check if invitation is valid"""
        return obj.is_valid()


class RiderInvitationListSerializer(serializers.ModelSerializer):
    """
    List serializer for rider invitations.
    Used for listing invitations by provider.
    """
    invited_by_name = serializers.SerializerMethodField()
    time_remaining_hours = serializers.SerializerMethodField()

    class Meta:
        model = RiderInvitation
        fields = [
            'id', 'rider_email', 'status', 'invited_at',
            'expires_at', 'invited_by_name', 'time_remaining_hours'
        ]
        read_only_fields = fields

    def get_invited_by_name(self, obj):
        """Get name of the person who sent invitation"""
        if obj.invited_by:
            return f"{obj.invited_by.first_name} {obj.invited_by.last_name}".strip()
        return "System"

    def get_time_remaining_hours(self, obj):
        """Get remaining time in hours"""
        if obj.is_expired:
            return 0
        time_remaining = obj.time_remaining
        return round(time_remaining.total_seconds() / 3600, 2)