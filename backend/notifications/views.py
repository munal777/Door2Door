from rest_framework import generics, permissions, status
from django.utils import timezone

from myproject.utils import api_response
from notifications.models import UserPushToken
from notifications.serializers import TokenRegisterSerializer


class RegisterPushTokenAPIView(generics.CreateAPIView):
    serializer_class = TokenRegisterSerializer
    permission_classes = [permissions.IsAuthenticated]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)

        if not serializer.is_valid():
            return api_response(
                error_message=serializer.errors,
                is_success=False,
                status_code=status.HTTP_400_BAD_REQUEST,
            )

        token = serializer.validated_data['token']
        platform = serializer.validated_data['platform']

        UserPushToken.objects.update_or_create(
            token=token,
            defaults={
                'user': request.user,
                'platform': platform,
                'is_active': True,
                'last_used_at': timezone.now(),
            },
        )

        return api_response(
            result={'message': 'Push token registered successfully.'},
            is_success=True,
            status_code=status.HTTP_200_OK,
        )


class UnregisterPushTokenAPIView(generics.GenericAPIView):
    """
    API endpoint to deactivate push tokens on logout.
    Marks all active tokens for the current user as inactive.
    """
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, *args, **kwargs):
        # Deactivate all active tokens for the current user
        updated_count = UserPushToken.objects.filter(
            user=request.user,
            is_active=True
        ).update(is_active=False)

        return api_response(
            result={
                'message': 'Push token(s) unregistered successfully.',
                'tokens_deactivated': updated_count
            },
            is_success=True,
            status_code=status.HTTP_200_OK,
        )
