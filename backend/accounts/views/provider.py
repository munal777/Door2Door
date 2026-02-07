from rest_framework import status, generics, permissions

from myproject.utils import api_response

from accounts.models.provider import CourierProvider
from accounts.parsers import NestedMultipartParser
from accounts.serializers.provider import CourierProviderRegistrationSerializer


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
