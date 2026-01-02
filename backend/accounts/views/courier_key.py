from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from accounts.models.provider import CourierProvider


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def manage_rider_registration_key(request):
    """
    Manage rider registration key for courier companies.
    Only accessible by courier staff members.
    """
    # Check if user is associated with a courier company
    if not request.courier:
        return Response(
            {'error': 'User is not associated with any courier company'},
            status=status.HTTP_403_FORBIDDEN
        )
    
    courier = request.courier
    
    if request.method == 'GET':
        # Return current registration key
        if not courier.rider_registration_key:
            return Response({
                'has_key': False,
                'message': 'No registration key generated yet. Generate new one.'
            })
        
        return Response({
            'has_key': True,
            'registration_key': courier.rider_registration_key,
            'active_riders': courier.riders.count(),
            'max_riders': courier.max_riders,
            'can_accept_riders': courier.riders.count() < courier.max_riders
        })
    
    elif request.method == 'POST':
        # Generate or regenerate registration key
        action = request.data.get('action', 'generate')  # 'generate' or 'regenerate'
        
        if action == 'regenerate' or not courier.rider_registration_key:
            key = courier.generate_rider_registration_key()
            
            return Response({
                'message': 'Registration key generated successfully',
                'registration_key': key,
                'active_riders': courier.riders.count(),
                'max_riders': courier.max_riders,
                'can_accept_riders': courier.riders.count() < courier.max_riders,
                'warning': 'Share this key only with authorized riders. Keep it secure.'
            }, status=status.HTTP_201_CREATED)
        
        return Response({
            'message': 'Registration key already exists',
            'registration_key': courier.rider_registration_key,
            'hint': 'Use action="regenerate" to create a new key'
        })
