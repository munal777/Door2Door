from rest_framework import status, generics
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated

from myproject.utils import api_response

from accounts.models.rider import Rider
from accounts.serializers.rider import (
    RiderRegistrationSerializer,
    RiderDetailSerializer,
)


class RiderRegistrationView(generics.CreateAPIView):
    """
    API endpoint for rider registration with invitation token.
    Riders must provide a valid invitation token from their courier company.
    """
    serializer_class = RiderRegistrationSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):
        """Handle rider registration"""
        serializer = self.get_serializer(data=request.data)
        
        if serializer.is_valid():
            try:
                rider = serializer.save()
                return api_response(
                    result=serializer.to_representation(rider),
                    is_success=True,
                    status_code=status.HTTP_201_CREATED
                )
            except Exception as e:
                return api_response(
                    error_message=f'Registration failed: {str(e)}',
                    is_success=False,
                    status_code=status.HTTP_400_BAD_REQUEST
                )
        
        return api_response(
            error_message=serializer.errors,
            is_success=False,
            status_code=status.HTTP_400_BAD_REQUEST
        )


class RiderProfileView(generics.RetrieveUpdateAPIView):
    """
    API endpoint for rider to view and update their profile.
    """
    serializer_class = RiderDetailSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        """Get the rider profile for the authenticated user"""
        try:
            return Rider.objects.select_related('user', 'company').get(
                user=self.request.user
            )
        except Rider.DoesNotExist:
            return None

    def get(self, request, *args, **kwargs):
        """Retrieve rider profile"""
        rider = self.get_object()
        if not rider:
            return api_response(
                error_message='Rider profile not found',
                is_success=False,
                status_code=status.HTTP_404_NOT_FOUND
            )
        
        serializer = self.get_serializer(rider)
        return api_response(
            result=serializer.data,
            is_success=True,
            status_code=status.HTTP_200_OK
        )

    def update(self, request, *args, **kwargs):
        """Update rider profile"""
        rider = self.get_object()
        if not rider:
            return api_response(
                error_message='Rider profile not found',
                is_success=False,
                status_code=status.HTTP_404_NOT_FOUND
            )
        
        # Only allow updating certain fields
        allowed_fields = [
            'emergency_contact_name', 'emergency_contact_phone',
            'vehicle_model', 'vehicle_color'
        ]
        
        data = {k: v for k, v in request.data.items() if k in allowed_fields}
        
        serializer = self.get_serializer(rider, data=data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return api_response(
                result=serializer.data,
                is_success=True,
                status_code=status.HTTP_200_OK
            )
        
        return api_response(
            error_message=serializer.errors,
            is_success=False,
            status_code=status.HTTP_400_BAD_REQUEST
        )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def update_availability_status(request):
    """
    Update rider's availability status (available/busy/offline).
    
    POST /api/accounts/riders/availability/
    Body: {"status": "available"}
    """
    if request.user.user_type != 'rider':
        return api_response(
            error_message='Only riders can update availability status',
            is_success=False,
            status_code=status.HTTP_403_FORBIDDEN
        )
    
    try:
        rider = Rider.objects.get(user=request.user)
    except Rider.DoesNotExist:
        return api_response(
            error_message='Rider profile not found',
            is_success=False,
            status_code=status.HTTP_404_NOT_FOUND
        )
    
    new_status = request.data.get('status')
    
    if new_status not in dict(Rider.AvailabilityStatus.choices):
        return api_response(
            error_message='Invalid status',
            result={'valid_statuses': list(dict(Rider.AvailabilityStatus.choices).keys())},
            is_success=False,
            status_code=status.HTTP_400_BAD_REQUEST
        )
    
    # Only allow availability changes if rider is operational
    if rider.operational_status != Rider.OperationalStatus.ACTIVE:
        return api_response(
            error_message='Cannot update availability. Your account is not active.',
            result={'operational_status': rider.operational_status},
            is_success=False,
            status_code=status.HTTP_403_FORBIDDEN
        )
    
    rider.availability_status = new_status
    rider.save(update_fields=['availability_status', 'updated_at'])
    
    return api_response(
        result={
            'message': 'Availability status updated successfully',
            'status': rider.availability_status
        },
        is_success=True,
        status_code=status.HTTP_200_OK
    )



# @api_view(['POST'])
# @permission_classes([AllowAny])
# def validate_invitation_token(request):
#     """
#     Validate an invitation token without creating an account.
#     Useful for front-end validation before form submission.
    
#     POST /api/accounts/riders/validate-invitation/
#     Body: {"invitation_token": "abc123..."}
#     """
    
#     invitation_token = request.data.get('invitation_token')
    
#     if not invitation_token:
#         return api_response(
#             error_message='Invitation token is required',
#             is_success=False,
#             status_code=status.HTTP_400_BAD_REQUEST
#         )
    
#     try:
#         invitation = RiderInvitation.objects.select_related('courier_provider').get(
#             invitation_token=invitation_token
#         )
        
#         # Check if invitation is valid
#         if not invitation.is_valid():
#             error_messages = {
#                 RiderInvitation.InvitationStatus.ACCEPTED: 'This invitation has already been used.',
#                 RiderInvitation.InvitationStatus.EXPIRED: 'This invitation has expired. Please request a new invitation.',
#                 RiderInvitation.InvitationStatus.REVOKED: 'This invitation has been revoked. Please contact the courier company.',
#             }
            
#             if invitation.is_expired:
#                 error_msg = 'This invitation has expired. Please request a new invitation.'
#             else:
#                 error_msg = error_messages.get(
#                     invitation.status,
#                     'This invitation is no longer valid.'
#                 )
            
#             return api_response(
#                 error_message=error_msg,
#                 is_success=False,
#                 status_code=status.HTTP_400_BAD_REQUEST
#             )
        
#         # Check if courier is active
#         if not invitation.courier_provider.is_active:
#             return api_response(
#                 error_message='The courier company is currently inactive.',
#                 is_success=False,
#                 status_code=status.HTTP_400_BAD_REQUEST
#             )
        
#         # Check rider capacity
#         current_riders = invitation.courier_provider.riders.count()
#         can_register = current_riders < invitation.courier_provider.max_riders
        
#         return api_response(
#             result={
#                 'valid': True,
#                 'courier_name': invitation.courier_provider.name,
#                 'courier_city': invitation.courier_provider.city,
#                 'rider_email': invitation.rider_email,
#                 'can_register': can_register,
#                 'riders_count': current_riders,
#                 'max_riders': invitation.courier_provider.max_riders,
#                 'expires_at': invitation.expires_at,
#                 'time_remaining_hours': round(invitation.time_remaining.total_seconds() / 3600, 2),
#                 'message': 'Valid invitation token' if can_register else 'Courier has reached maximum capacity'
#             },
#             is_success=True,
#             status_code=status.HTTP_200_OK
#         )
    
#     except RiderInvitation.DoesNotExist:
#         return api_response(
#             error_message='Invalid invitation token. Please check your email link.',
#             is_success=False,
#             status_code=status.HTTP_404_NOT_FOUND
#         )