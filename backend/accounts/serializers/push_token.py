from rest_framework import serializers

from accounts.models import UserPushToken


class UserPushTokenRegisterSerializer(serializers.Serializer):
    token = serializers.CharField(max_length=255)
    platform = serializers.ChoiceField(
        choices=UserPushToken.Platform.choices,
        default=UserPushToken.Platform.UNKNOWN,
    )

    def validate_token(self, value):
        token = value.strip()
        if not token:
            raise serializers.ValidationError('Push token is required.')
        return token
