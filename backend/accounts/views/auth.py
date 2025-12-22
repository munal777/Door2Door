from rest_framework import status, generics, permissions
from rest_framework_simplejwt.views import TokenObtainPairView

from myproject.utils import api_response
from accounts.serializers.auth import UserRegisrationSerializer, LoginUserSerializer


class UserRegistrationView(generics.CreateAPIView):
    """
    API endpoint for normal user registration.    
    Allows any user to register a new account.
    """
    serializer_class = UserRegisrationSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        
        if serializer.is_valid():
            user = serializer.save()
            
            return api_response(
                result={
                    'message': 'User registered successfully. You can now login with your credentials.'
                },
                is_success=True,
                status_code=status.HTTP_201_CREATED
            )
        
        return api_response(
            error_message=serializer.errors,
            is_success=False,
            status_code=status.HTTP_400_BAD_REQUEST
        )


class UserLoginView(TokenObtainPairView):
    serializer_class = LoginUserSerializer
    permission_classes = [permissions.AllowAny]

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)

        if not serializer.is_valid():
            return api_response(
            error_message=serializer.errors,
            is_success=False,
            status_code=status.HTTP_400_BAD_REQUEST
        )

        return api_response(
            result=serializer.validated_data,
            is_success=True,
            status_code=status.HTTP_200_OK
        )