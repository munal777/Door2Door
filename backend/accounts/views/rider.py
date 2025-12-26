from django.db import transaction
from django.contrib.contenttypes.models import ContentType

from rest_framework import status, generics, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny, IsAuthenticated

from accounts.models.rider import Rider
from accounts.models.provider import CourierProvider
from accounts.serializers.rider import (
    RiderRegistrationSerializer,
    RiderDetailSerializer,
)


class RiderRegistrationView(generics.CreateAPIView):
    """
    API endpoint for rider registration.
    Riders must provide a valid registration key from their courier company.
    
    POST /api/accounts/riders/register/
    """
    serializer_class = RiderRegistrationSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):
        """Handle rider registration"""
        serializer = self.get_serializer(data=request.data)
        
        if serializer.is_valid():
            try:
                rider = serializer.save()
                return Response(
                    serializer.to_representation(rider),
                    status=status.HTTP_201_CREATED
                )
            except Exception as e:
                return Response(
                    {'error': f'Registration failed: {str(e)}'},
                    status=status.HTTP_400_BAD_REQUEST
                )
        
        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


class RiderProfileView(generics.RetrieveUpdateAPIView):
    """
    API endpoint for rider to view and update their profile.
    
    GET /api/accounts/riders/profile/
    PUT /api/accounts/riders/profile/
    PATCH /api/accounts/riders/profile/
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
            return Response(
                {'error': 'Rider profile not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        serializer = self.get_serializer(rider)
        return Response(serializer.data)

    def update(self, request, *args, **kwargs):
        """Update rider profile"""
        rider = self.get_object()
        if not rider:
            return Response(
                {'error': 'Rider profile not found'},
                status=status.HTTP_404_NOT_FOUND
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
            return Response(serializer.data)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([AllowAny])
def validate_registration_key(request):
    """
    Validate a courier registration key without creating an account.
    Useful for front-end validation before form submission.
    
    POST /api/accounts/riders/validate-key/
    Body: {"registration_key": "ABC123XYZ"}
    """
    registration_key = request.data.get('registration_key')
    
    if not registration_key:
        return Response(
            {'error': 'Registration key is required'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    try:
        courier = CourierProvider.objects.get(
            rider_registration_key=registration_key,
            is_active=True
        )
        
        # Check rider capacity
        current_riders = courier.riders.count()
        can_register = current_riders < courier.max_riders
        
        return Response({
            'valid': True,
            'courier_name': courier.name,
            'courier_city': courier.city,
            'can_register': can_register,
            'riders_count': current_riders,
            'max_riders': courier.max_riders,
            'message': 'Valid registration key' if can_register else 'Courier has reached maximum capacity'
        })
    
    except CourierProvider.DoesNotExist:
        return Response(
            {
                'valid': False,
                'error': 'Invalid registration key. Please check with your courier company.'
            },
            status=status.HTTP_404_NOT_FOUND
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
        return Response(
            {'error': 'Only riders can update availability status'},
            status=status.HTTP_403_FORBIDDEN
        )
    
    try:
        rider = Rider.objects.get(user=request.user)
    except Rider.DoesNotExist:
        return Response(
            {'error': 'Rider profile not found'},
            status=status.HTTP_404_NOT_FOUND
        )
    
    new_status = request.data.get('status')
    
    if new_status not in dict(Rider.AvailabilityStatus.choices):
        return Response(
            {
                'error': 'Invalid status',
                'valid_statuses': list(dict(Rider.AvailabilityStatus.choices).keys())
            },
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Only allow availability changes if rider is operational
    if rider.operational_status != Rider.OperationalStatus.ACTIVE:
        return Response(
            {
                'error': 'Cannot update availability. Your account is not active.',
                'operational_status': rider.operational_status
            },
            status=status.HTTP_403_FORBIDDEN
        )
    
    rider.availability_status = new_status
    rider.save(update_fields=['availability_status', 'updated_at'])
    
    return Response({
        'message': 'Availability status updated successfully',
        'status': rider.availability_status
    })
