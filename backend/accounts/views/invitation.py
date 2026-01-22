from rest_framework import status, generics
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from django.shortcuts import get_object_or_404

from myproject.utils import api_response
from accounts.models.invitation import RiderInvitation
from accounts.models.provider import CourierProvider
from accounts.serializers.invitation import (
    SendRiderInvitationSerializer,
    RiderInvitationDetailSerializer,
    RiderInvitationListSerializer,
    ValidateInvitationSerializer
)
from accounts.services.email_service import send_rider_invitation_email
from accounts.permissions import IsProviderAdmin


class SendRiderInvitationView(generics.CreateAPIView):
    """
    API endpoint for provider admin to send rider invitation.
    Only courier provider admins can send invitations.
    
    POST /api/accounts/invitations/send/
    Body: {"rider_email": "rider@example.com"}
    """
    serializer_class = SendRiderInvitationSerializer
    permission_classes = [IsAuthenticated, IsProviderAdmin]

    def create(self, request, *args, **kwargs):
        """Send rider invitation"""
        # Get courier provider for the authenticated admin
        try:
            courier_provider = CourierProvider.objects.get(
                courierstaffs__user=request.user,
                courierstaffs__role='admin',
                is_active=True
            )
        except CourierProvider.DoesNotExist:
            return api_response(
                error_message='You are not authorized to send invitations. Only courier provider admins can send invitations.',
                is_success=False,
                status_code=status.HTTP_403_FORBIDDEN
            )

        # Add context to serializer
        serializer = self.get_serializer(
            data=request.data,
            context={
                'courier_provider': courier_provider,
                'invited_by': request.user
            }
        )

        if serializer.is_valid():
            try:
                invitation = serializer.save()
                
                # Send invitation email
                email_sent = send_rider_invitation_email(invitation)
                
                if not email_sent:
                    # If email fails, delete the invitation
                    invitation.delete()
                    return api_response(
                        error_message='Failed to send invitation email. Please try again.',
                        is_success=False,
                        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR
                    )
                
                # Return detailed invitation data
                detail_serializer = RiderInvitationDetailSerializer(invitation)
                
                return api_response(
                    result={
                        **detail_serializer.data,
                        'message': f'Invitation sent successfully to {invitation.rider_email}'
                    },
                    is_success=True,
                    status_code=status.HTTP_201_CREATED
                )
            except Exception as e:
                return api_response(
                    error_message=f'Failed to send invitation: {str(e)}',
                    is_success=False,
                    status_code=status.HTTP_400_BAD_REQUEST
                )

        return api_response(
            error_message=serializer.errors,
            is_success=False,
            status_code=status.HTTP_400_BAD_REQUEST
        )


class RiderInvitationListView(generics.ListAPIView):
    """
    API endpoint to list all invitations sent by a courier provider.
    Only accessible by provider admins.
    
    GET /api/accounts/invitations/
    Query params: ?status=pending (optional filter)
    """
    serializer_class = RiderInvitationListSerializer
    permission_classes = [IsAuthenticated, IsProviderAdmin]

    def get_queryset(self):
        """Get invitations for the provider"""
        try:
            courier_provider = CourierProvider.objects.get(
                courierstaffs__user=self.request.user,
                courierstaffs__role='admin',
                is_active=True
            )
        except CourierProvider.DoesNotExist:
            return RiderInvitation.objects.none()

        queryset = RiderInvitation.objects.filter(
            courier_provider=courier_provider
        ).select_related('invited_by')

        # Filter by status if provided
        status_filter = self.request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(status=status_filter)

        return queryset

    def list(self, request, *args, **kwargs):
        """List invitations"""
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        
        return api_response(
            result={
                'count': queryset.count(),
                'invitations': serializer.data
            },
            is_success=True,
            status_code=status.HTTP_200_OK
        )


class RiderInvitationDetailView(generics.RetrieveAPIView):
    """
    API endpoint to get details of a specific invitation.
    Only accessible by provider admins.
    
    GET /api/accounts/invitations/<id>/
    """
    serializer_class = RiderInvitationDetailSerializer
    permission_classes = [IsAuthenticated, IsProviderAdmin]

    def get_queryset(self):
        """Get invitations for the provider"""
        try:
            courier_provider = CourierProvider.objects.get(
                courierstaffs__user=self.request.user,
                courierstaffs__role='admin',
                is_active=True
            )
        except CourierProvider.DoesNotExist:
            return RiderInvitation.objects.none()

        return RiderInvitation.objects.filter(
            courier_provider=courier_provider
        ).select_related('invited_by', 'courier_provider')

    def retrieve(self, request, *args, **kwargs):
        """Get invitation details"""
        invitation = self.get_object()
        serializer = self.get_serializer(invitation)
        
        return api_response(
            result=serializer.data,
            is_success=True,
            status_code=status.HTTP_200_OK
        )


@api_view(['POST'])
@permission_classes([IsAuthenticated, IsProviderAdmin])
def revoke_invitation(request, invitation_id):
    """
    Revoke a pending invitation.
    Only provider admins can revoke invitations.
    
    POST /api/accounts/invitations/<id>/revoke/
    """
    try:
        courier_provider = CourierProvider.objects.get(
            courierstaffs__user=request.user,
            courierstaffs__role='admin',
            is_active=True
        )
    except CourierProvider.DoesNotExist:
        return api_response(
            error_message='You are not authorized to revoke invitations.',
            is_success=False,
            status_code=status.HTTP_403_FORBIDDEN
        )

    invitation = get_object_or_404(
        RiderInvitation,
        id=invitation_id,
        courier_provider=courier_provider
    )

    if invitation.revoke():
        return api_response(
            result={
                'message': f'Invitation to {invitation.rider_email} has been revoked.',
                'invitation_id': invitation.id
            },
            is_success=True,
            status_code=status.HTTP_200_OK
        )
    else:
        return api_response(
            error_message='Cannot revoke invitation. It may have already been accepted, expired, or revoked.',
            is_success=False,
            status_code=status.HTTP_400_BAD_REQUEST
        )


@api_view(['POST'])
@permission_classes([AllowAny])
def validate_invitation(request):
    """
    Validate an invitation token without creating an account.
    Useful for front-end validation before rider registration form.
    
    POST /api/accounts/invitations/validate/
    Body: {"invitation_token": "abc123..."}
    """
    serializer = ValidateInvitationSerializer(data=request.data)
    
    if serializer.is_valid():
        invitation = serializer.context.get('invitation')
        
        return api_response(
            result={
                'valid': True,
                'courier_name': invitation.courier_provider.name,
                'courier_city': invitation.courier_provider.city,
                'rider_email': invitation.rider_email,
                'expires_at': invitation.expires_at,
                'time_remaining_hours': round(invitation.time_remaining.total_seconds() / 3600, 2),
                'message': 'Valid invitation token'
            },
            is_success=True,
            status_code=status.HTTP_200_OK
        )
    
    return api_response(
        error_message=serializer.errors,
        is_success=False,
        status_code=status.HTTP_400_BAD_REQUEST
    )


@api_view(['POST'])
@permission_classes([IsAuthenticated, IsProviderAdmin])
def resend_invitation(request, invitation_id):
    """
    Resend invitation email for a pending invitation.
    Only provider admins can resend invitations.
    
    POST /api/accounts/invitations/<id>/resend/
    """
    try:
        courier_provider = CourierProvider.objects.get(
            courierstaffs__user=request.user,
            courierstaffs__role='admin',
            is_active=True
        )
    except CourierProvider.DoesNotExist:
        return api_response(
            error_message='You are not authorized to resend invitations.',
            is_success=False,
            status_code=status.HTTP_403_FORBIDDEN
        )

    invitation = get_object_or_404(
        RiderInvitation,
        id=invitation_id,
        courier_provider=courier_provider
    )

    if invitation.status != RiderInvitation.InvitationStatus.PENDING:
        return api_response(
            error_message='Can only resend pending invitations.',
            is_success=False,
            status_code=status.HTTP_400_BAD_REQUEST
        )

    # Send invitation email
    email_sent = send_rider_invitation_email(invitation)
    
    if email_sent:
        return api_response(
            result={
                'message': f'Invitation resent successfully to {invitation.rider_email}',
                'invitation_id': invitation.id
            },
            is_success=True,
            status_code=status.HTTP_200_OK
        )
    else:
        return api_response(
            error_message='Failed to resend invitation email. Please try again.',
            is_success=False,
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
