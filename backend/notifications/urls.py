from django.urls import path

from notifications.views import (
    RegisterPushTokenAPIView,
    UnregisterPushTokenAPIView,
)

urlpatterns = [
    path('push-token/', RegisterPushTokenAPIView.as_view(), name='register-push-token'),
    path('push-token/unregister/', UnregisterPushTokenAPIView.as_view(), name='unregister-push-token'),
]
