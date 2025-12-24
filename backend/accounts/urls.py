from django.urls import path

from accounts.views.auth import UserRegistrationView, UserLoginView
from accounts.views.provider import (
    CourierProviderRegistrationView,
    ApproveCourierProviderView,
    CourierProviderListView,
    CourierProviderDetailView,
    check_registration_status
)

urlpatterns = [
    path('auth/register/', UserRegistrationView.as_view(), name='user-register'),
    path('auth/login/', UserLoginView.as_view(), name='user-login'),

    # Courier Provider URLs
    path('provider/register/', CourierProviderRegistrationView.as_view(), name='provider-register'),
    path('provider/check-status/', check_registration_status, name='provider-check-status'),
    # Admin endpoints for managing providers
    path('provider/', CourierProviderListView.as_view(), name='provider-list'),
    path('provider/<int:pk>/', CourierProviderDetailView.as_view(), name='provider-detail'),
    path('provider/<int:provider_id>/approve/', ApproveCourierProviderView.as_view(), name='provider-approve'),
]

    