from rest_framework import status, generics
from rest_framework.permissions import AllowAny

from myproject.utils import api_response

from accounts.serializers.staff import CourierStaffRegistrationSerializer


class CourierStaffRegistrationView(generics.CreateAPIView):
    """
    API endpoint for courier staff registration with invitation token.
    Staff must provide a valid invitation token (for admin/operations role).
    """
    serializer_class = CourierStaffRegistrationSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):
        """Handle staff registration"""
        serializer = self.get_serializer(data=request.data)
        
        if serializer.is_valid():
            try:
                staff = serializer.save()
                return api_response(
                    result={
                        'message': 'Courier staff registration successful.'
                    },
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
