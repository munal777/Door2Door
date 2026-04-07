from django.db import transaction
from django.contrib.auth import get_user_model

from rest_framework import serializers

from accounts.models.provider import CourierStaff
from accounts.models.invitation import ProviderInvitation
from accounts.serializers.auth import UserRegisrationSerializer

User = get_user_model()


class CourierStaffRegistrationSerializer(serializers.Serializer):
    """
    Serializer for Courier Staff registration using an invitation token.
    The staff must provide a valid invitation token meant for admins or operations.
    """
    
    # Invitation Token
    invitation_token = serializers.CharField(
        max_length=64,
        write_only=True
    )
    
    user = UserRegisrationSerializer(write_only=True)

    def validate_invitation_token(self, value):
        """Validate that the invitation token exists and is valid"""
        
        try:
            invitation = ProviderInvitation.objects.select_related('courier_provider').get(
                invitation_token=value
            )
            
            # Check if invitation is valid
            if not invitation.is_valid():
                if invitation.status == ProviderInvitation.InvitationStatus.ACCEPTED:
                    raise serializers.ValidationError("This invitation has already been used.")
                elif invitation.status == ProviderInvitation.InvitationStatus.EXPIRED or invitation.is_expired:
                    raise serializers.ValidationError("This invitation has expired. Please request a new invitation.")
                elif invitation.status == ProviderInvitation.InvitationStatus.REVOKED:
                    raise serializers.ValidationError("This invitation has been revoked. Please contact the courier company.")
                else:
                    raise serializers.ValidationError("This invitation is no longer valid.")
            
            # Check if courier is active
            if not invitation.courier_provider.is_active:
                raise serializers.ValidationError(
                    "The courier company is currently inactive. Please contact them for more information."
                )
            
            # Staff checks
            if invitation.role not in [ProviderInvitation.InvitationRole.ADMIN, ProviderInvitation.InvitationRole.OPERATIONS]:
                raise serializers.ValidationError(
                    "This invitation token is not authorized for staff registration."
                )
            
            # Store invitation in context for use in create method
            self.context['invitation'] = invitation
            
        except ProviderInvitation.DoesNotExist:
            raise serializers.ValidationError(
                "Invalid invitation token. Please check your email link."
            )
        
        return value

    def validate(self, data):
        """Cross-field validation"""
        
        # Email validation - must match invitation email
        invitation = self.context.get('invitation')
        if invitation:
            user_email = data['user'].get("email")
            if user_email != invitation.email:
                raise serializers.ValidationError({
                    'user': {
                        'email': f"Email must match the invitation email: {invitation.email}"
                    }
                })
        
        return data

    @transaction.atomic
    def create(self, validated_data):
        """Create user account and staff profile"""
        
        user_data = validated_data.pop('user')

        # Get invitation from context (already validated)
        invitation = self.context.get('invitation')
        
        if not invitation:
            raise serializers.ValidationError("Invitation not found in context.")
        
        # Get courier company from invitation
        courier = invitation.courier_provider
        
        # Create user using nested serializer
        user_serializer = UserRegisrationSerializer(data=user_data)
        user_serializer.is_valid(raise_exception=True)
        user_instance = user_serializer.save(user_type=User.UserType.COURIER_STAFF, is_active=True)
        
        # Map ProviderInvitation role to CourierStaff role
        role_map = {
            ProviderInvitation.InvitationRole.ADMIN: CourierStaff.StaffRole.ADMIN,
            ProviderInvitation.InvitationRole.OPERATIONS: CourierStaff.StaffRole.OPERATIONS,
        }
        staff_role = role_map.get(invitation.role, CourierStaff.StaffRole.OPERATIONS)

        # Create staff profile
        staff = CourierStaff.objects.create(
            user=user_instance,
            company=courier,
            role=staff_role
        )
        
        # Mark invitation as accepted
        invitation.accept()
        
        return staff
