from django.urls import path

from accounts.views.auth import (
    UserRegistrationView, 
    UserLoginView,
    SendOTPView,
    ValidateOTPView,
    ChangePasswordAPIView,
)
from accounts.views.provider import (
    CourierProviderRegistrationView,
    ApproveCourierProviderView,
    CourierProviderListView,
    CourierProviderDetailView,
    check_registration_status
)
from accounts.views.rider import (
    RiderRegistrationView,
    RiderProfileView,
    validate_invitation_token,
    update_availability_status,
)
from accounts.views.courier_key import manage_rider_registration_key
from accounts.views.invitation import (
    SendRiderInvitationView,
    RiderInvitationListView,
    RiderInvitationDetailView,
    revoke_invitation,
    validate_invitation,
    resend_invitation,
)

urlpatterns = [
    path('auth/register/', UserRegistrationView.as_view(), name='user-register'),
    path('auth/login/', UserLoginView.as_view(), name='user-login'),
    path('auth/send-otp/', SendOTPView.as_view(), name='send-otp'),
    path('auth/validate-otp/', ValidateOTPView.as_view(), name='validate-otp'),
    path('auth/change-password/', ChangePasswordAPIView.as_view(), name='change-password'),

    # Courier Provider URLs
    path('provider/register/', CourierProviderRegistrationView.as_view(), name='provider-register'),
    path('provider/check-status/', check_registration_status, name='provider-check-status'),
    path('provider/registration-key/', manage_rider_registration_key, name='provider-registration-key'),
    # Admin endpoints for managing providers
    path('provider/', CourierProviderListView.as_view(), name='provider-list'),
    path('provider/<int:pk>/', CourierProviderDetailView.as_view(), name='provider-detail'),
    path('provider/<int:provider_id>/approve/', ApproveCourierProviderView.as_view(), name='provider-approve'),
    
    # Rider Invitation URLs (NEW)
    path('invitations/send/', SendRiderInvitationView.as_view(), name='send-rider-invitation'),
    path('invitations/', RiderInvitationListView.as_view(), name='rider-invitation-list'),
    path('invitations/<int:pk>/', RiderInvitationDetailView.as_view(), name='rider-invitation-detail'),
    path('invitations/<int:invitation_id>/revoke/', revoke_invitation, name='revoke-invitation'),
    path('invitations/<int:invitation_id>/resend/', resend_invitation, name='resend-invitation'),
    path('invitations/validate/', validate_invitation, name='validate-invitation'),
    
    # Rider URLs
    path('riders/register/', RiderRegistrationView.as_view(), name='rider-register'),
    path('riders/validate-invitation/', validate_invitation_token, name='rider-validate-invitation'),
    path('riders/profile/', RiderProfileView.as_view(), name='rider-profile'),
    path('riders/availability/', update_availability_status, name='rider-availability'),
]

    