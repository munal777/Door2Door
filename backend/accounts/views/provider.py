from rest_framework import status, generics, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.shortcuts import get_object_or_404

from accounts.models.provider import CourierProvider
from accounts.models.user import User
from accounts.serializers.provider import (
    CourierProviderRegistrationSerializer,
    CourierProviderApprovalSerializer,
    CourierProviderDetailSerializer
)


class IsSystemAdmin(permissions.BasePermission):
    """Custom permission for System Admin only"""
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated and 
            request.user.user_type in [User.UserType.SYSTEM_ADMIN, User.UserType.SYSTEM_SUPER_ADMIN]
        )


class CourierProviderRegistrationView(generics.CreateAPIView):
    """
    API endpoint for courier provider registration.
    
    POST /api/providers/register/
    
    Accepts:
    - Company information
    - Multiple document uploads
    
    Process:
    1. Validates company details and documents
    2. Creates CourierProvider record with status UNDER_REVIEW
    3. Creates DocumentVerification records for each document
    4. Returns success response
    
    No authentication required (public registration endpoint)
    """
    serializer_class = CourierProviderRegistrationSerializer
    permission_classes = [permissions.AllowAny]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        
        if serializer.is_valid():
            courier_provider = serializer.save()
            
            return Response({
                'success': True,
                'message': 'Courier provider registration submitted successfully. '
                          'Your application is under review. You will receive an email '
                          'with login credentials once approved.',
                'data': {
                    'id': courier_provider.id,
                    'name': courier_provider.name,
                    'company_email': courier_provider.company_email,
                    'operational_status': courier_provider.operational_status,
                    'created_at': courier_provider.created_at,
                }
            }, status=status.HTTP_201_CREATED)
        
        return Response({
            'success': False,
            'message': 'Registration failed. Please check the errors below.',
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([IsSystemAdmin])
def approve_courier_provider(request, provider_id):
    """
    API endpoint for admin to approve/reject courier provider registration.
    
    POST /api/providers/<id>/approve/
    
    Permissions: System Admin only
    
    Request Body:
    {
        "action": "approve" or "reject",
        "rejection_reason": "reason text" (required if action is reject)
    }
    
    Process for APPROVE:
    1. Validates admin permissions
    2. Updates all documents to APPROVED
    3. Sets operational status to ACTIVE
    4. Creates admin user account for courier
    5. Generates secure password
    6. Sends credentials via email
    
    Process for REJECT:
    1. Updates documents to REJECTED
    2. Sets operational status to SUSPENDED
    3. Sends rejection notification email
    """
    courier_provider = get_object_or_404(CourierProvider, id=provider_id)
    
    # Check if provider is in correct status
    if courier_provider.operational_status not in [
        CourierProvider.OperationalStatus.UNDER_REVIEW,
        CourierProvider.OperationalStatus.PENDING_DOCUMENTS
    ]:
        return Response({
            'success': False,
            'message': f'Cannot process provider with status: {courier_provider.operational_status}'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    serializer = CourierProviderApprovalSerializer(data=request.data)
    
    if not serializer.is_valid():
        return Response({
            'success': False,
            'message': 'Invalid request data.',
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)
    
    action = serializer.validated_data['action']
    
    try:
        if action == 'approve':
            result = serializer.approve_provider(courier_provider, request.user)
            return Response({
                'success': True,
                'message': result['message'],
                'data': {
                    'provider_id': result['courier_provider'].id,
                    'provider_name': result['courier_provider'].name,
                    'admin_email': result['admin_user'].email,
                    'operational_status': result['courier_provider'].operational_status,
                }
            }, status=status.HTTP_200_OK)
        
        elif action == 'reject':
            rejection_reason = serializer.validated_data.get('rejection_reason', '')
            result = serializer.reject_provider(courier_provider, request.user, rejection_reason)
            return Response({
                'success': True,
                'message': result['message'],
                'data': {
                    'provider_id': result['courier_provider'].id,
                    'provider_name': result['courier_provider'].name,
                    'operational_status': result['courier_provider'].operational_status,
                }
            }, status=status.HTTP_200_OK)
    
    except Exception as e:
        return Response({
            'success': False,
            'message': f'An error occurred: {str(e)}'
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class CourierProviderListView(generics.ListAPIView):
    """
    API endpoint to list all courier providers (Admin only)
    
    GET /api/providers/
    
    Query Parameters:
    - status: Filter by operational status (pending_documents, under_review, active, suspended)
    """
    serializer_class = CourierProviderDetailSerializer
    permission_classes = [IsSystemAdmin]
    
    def get_queryset(self):
        queryset = CourierProvider.objects.all()
        
        # Filter by status if provided
        status_filter = self.request.query_params.get('status', None)
        if status_filter:
            queryset = queryset.filter(operational_status=status_filter)
        
        return queryset.order_by('-created_at')


class CourierProviderDetailView(generics.RetrieveAPIView):
    """
    API endpoint to get courier provider details
    
    GET /api/providers/<id>/
    """
    serializer_class = CourierProviderDetailSerializer
    permission_classes = [IsSystemAdmin]
    queryset = CourierProvider.objects.all()


@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def check_registration_status(request):
    """
    Public endpoint to check registration status using registration number or email
    
    GET /api/providers/check-status/?email=company@example.com
    GET /api/providers/check-status/?registration_number=REG123
    """
    email = request.query_params.get('email')
    registration_number = request.query_params.get('registration_number')
    
    if not email and not registration_number:
        return Response({
            'success': False,
            'message': 'Please provide either email or registration_number'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    try:
        if email:
            provider = CourierProvider.objects.get(company_email=email)
        else:
            provider = CourierProvider.objects.get(registration_number=registration_number)
        
        return Response({
            'success': True,
            'data': {
                'name': provider.name,
                'operational_status': provider.operational_status,
                'created_at': provider.created_at,
                'message': get_status_message(provider.operational_status)
            }
        }, status=status.HTTP_200_OK)
    
    except CourierProvider.DoesNotExist:
        return Response({
            'success': False,
            'message': 'No registration found with the provided information.'
        }, status=status.HTTP_404_NOT_FOUND)


def get_status_message(operational_status):
    """Helper function to get user-friendly status message"""
    messages = {
        'pending_documents': 'Your registration is pending. Please submit required documents.',
        'under_review': 'Your registration is under review. You will receive an email once approved.',
        'active': 'Your registration is approved and active. Check your email for login credentials.',
        'suspended': 'Your registration has been suspended. Please contact support for more information.'
    }
    return messages.get(operational_status, 'Unknown status')
