from django.urls import path
from accounts.views.provider import (
    CourierProviderRegistrationView,
    approve_courier_provider,
    CourierProviderListView,
    CourierProviderDetailView,
    check_registration_status
)

urlpatterns = [
    # Public registration endpoint
    path('register/', CourierProviderRegistrationView.as_view(), name='provider-register'),
    
    # Public status check endpoint
    path('check-status/', check_registration_status, name='provider-check-status'),
    
    # Admin endpoints for managing providers
    path('', CourierProviderListView.as_view(), name='provider-list'),
    path('<int:pk>/', CourierProviderDetailView.as_view(), name='provider-detail'),
    path('<int:provider_id>/approve/', approve_courier_provider, name='provider-approve'),
]
