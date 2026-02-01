from rest_framework import status, generics, permissions
from rest_framework.decorators import api_view, permission_classes

from django.shortcuts import get_object_or_404

from myproject.permissions import IsSystemAdmin
from myproject.utils import api_response

from accounts.models.provider import CourierProvider
from accounts.parsers import NestedMultipartParser
from accounts.serializers.provider import (
    CourierProviderRegistrationSerializer,
    CourierProviderApprovalSerializer,
    CourierProviderDetailSerializer
)

class CourierProviderRegistrationView(generics.CreateAPIView):
    """
    API endpoint for courier provider registration.
    """
    serializer_class = CourierProviderRegistrationSerializer
    permission_classes = [permissions.AllowAny]
    parser_classes = [NestedMultipartParser]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        
        if serializer.is_valid():
            serializer.save()
            
            return api_response(
                result={
                    'message': 'Courier provider registration submitted successfully. '
                              'Your application is under review. You will receive an email '
                              'with login credentials once approved.'
                },
                is_success=True,
                status_code=status.HTTP_201_CREATED
            )
        
        return api_response(
            error_message=serializer.errors,
            is_success=False,
            status_code=status.HTTP_400_BAD_REQUEST
        )

class ApproveCourierProviderView(generics.CreateAPIView):
    """
    API endpoint for admin to approve/reject courier provider registration.
    """
    permission_classes = [IsSystemAdmin]
    serializer_class = CourierProviderApprovalSerializer

    def create(self, request, *args, **kwargs):
        provider_id = self.kwargs.get('provider_id')
        courier_provider = get_object_or_404(CourierProvider, id=provider_id)
        
        # Check if provider is in correct status
        if courier_provider.operational_status not in [
            CourierProvider.OperationalStatus.UNDER_REVIEW,
            CourierProvider.OperationalStatus.PENDING_DOCUMENTS
        ]:
            return api_response(
                error_message=f'Cannot process provider with status: {courier_provider.operational_status}',
                is_success=False,
                status_code=status.HTTP_400_BAD_REQUEST
            )
        
        serializer = self.get_serializer(data=request.data)
        
        if not serializer.is_valid():
            return api_response(
                error_message=serializer.errors,
                is_success=False,
                status_code=status.HTTP_400_BAD_REQUEST
            )
        
        action = serializer.validated_data['action']
        
        try:
            if action == 'approve':
                result = serializer.approve_provider(courier_provider, request.user)
                provider = result['courier_provider']
                admin = result['admin_user']
                
                return api_response(
                    result={
                        'provider_id': provider.id,
                        'provider_name': provider.name,
                        'company_email': provider.company_email,
                        'admin_email': admin.email,
                        'operational_status': str(provider.operational_status),
                        'message': result['message']
                    },
                    is_success=True,
                    status_code=status.HTTP_200_OK
                )
            
            elif action == 'reject':
                rejection_reason = serializer.validated_data.get('rejection_reason', '')
                result = serializer.reject_provider(courier_provider, request.user, rejection_reason)
                provider = result['courier_provider']
                
                return api_response(
                    result={
                        'provider_id': provider.id,
                        'provider_name': provider.name,
                        'company_email': provider.company_email,
                        'operational_status': provider.operational_status,
                        'rejection_reason': rejection_reason,
                        'message': result['message']
                    },
                    is_success=True,
                    status_code=status.HTTP_200_OK
                )
        
        except Exception as e:
            import traceback
            print(traceback.format_exc())  # Debug: print full traceback
            return api_response(
                error_message=f'An error occurred: {str(e)}',
                is_success=False,
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    


class CourierProviderListView(generics.ListAPIView):
    """
    API endpoint to list all courier providers (Admin only)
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
    
    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        
        return api_response(
            result=serializer.data,
            is_success=True,
            status_code=status.HTTP_200_OK
        )


class CourierProviderDetailView(generics.RetrieveAPIView):
    """
    API endpoint to get courier provider details
    """
    serializer_class = CourierProviderDetailSerializer
    permission_classes = [IsSystemAdmin]
    queryset = CourierProvider.objects.all()

    def get_object(self):
        queryset = self.get_queryset()
        provider_id = self.kwargs.get("pk")
        obj = get_object_or_404(queryset, id=provider_id)
        self.check_object_permissions(self.request, obj)
        return obj

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance)
        
        return api_response(
            result=serializer.data,
            is_success=True,
            status_code=status.HTTP_200_OK
        )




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
        return api_response(
            error_message='Please provide either email or registration_number',
            is_success=False,
            status_code=status.HTTP_400_BAD_REQUEST
        )
    
    try:
        if email:
            provider = CourierProvider.objects.get(company_email=email)
        else:
            provider = CourierProvider.objects.get(registration_number=registration_number)
        
        return api_response(
            result={
                'name': provider.name,
                'operational_status': provider.operational_status,
                'created_at': provider.created_at,
                'message': get_status_message(provider.operational_status)
            },
            is_success=True,
            status_code=status.HTTP_200_OK
        )
    
    except CourierProvider.DoesNotExist:
        return api_response(
            error_message='No registration found with the provided information.',
            is_success=False,
            status_code=status.HTTP_404_NOT_FOUND
        )


def get_status_message(operational_status):
    """Helper function to get user-friendly status message"""
    messages = {
        'pending_documents': 'Your registration is pending. Please submit required documents.',
        'under_review': 'Your registration is under review. You will receive an email once approved.',
        'active': 'Your registration is approved and active. Check your email for login credentials.',
        'suspended': 'Your registration has been suspended. Please contact support for more information.'
    }
    return messages.get(operational_status, 'Unknown status')
