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
    
    GET: Retrieve current registration key
    POST: Generate/regenerate registration key
    
    Endpoint: /api/accounts/provider/registration-key/
    """
    # Check if user is associated with a courier provider
    try:
        # Assuming the courier provider is linked through user somehow
        # This could be through a staff relationship or direct ownership
        # Adjust based on your actual model relationships
        courier = CourierProvider.objects.get(company_email=request.user.email)
    except CourierProvider.DoesNotExist:
        return Response(
            {'error': 'Courier provider not found for this user'},
            status=status.HTTP_404_NOT_FOUND
        )
    
    if request.method == 'GET':
        # Return current registration key
        if not courier.rider_registration_key:
            return Response({
                'has_key': False,
                'message': 'No registration key generated yet. Use POST to generate one.'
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
