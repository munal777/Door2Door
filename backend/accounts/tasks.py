from django.tasks import task
from accounts.services import (
    send_provider_approval_email,
    send_provider_rejection_email,
    send_otp_email_service,
    send_rider_invitation_email,
)


@task
def send_approval_email(provider_id, email, password):
    """
    Async task to send approval email to courier provider.
    """
    from accounts.models.provider import CourierProvider
    courier = CourierProvider.objects.get(id=provider_id)
    return send_provider_approval_email(courier, email, password)


@task
def send_rejection_email(provider_id, rejection_reason):
    """
    Async task to send rejection email to courier provider.
    """
    from accounts.models.provider import CourierProvider
    courier = CourierProvider.objects.get(id=provider_id)
    return send_provider_rejection_email(courier, rejection_reason)


@task
def send_otp_email(email, otp_code):
    """
    Async task to send OTP email for verification.
    """
    return send_otp_email_service(email, otp_code)

@task
def rider_invitation_email(invitation):
    """
    Async task to send rider email for invitation.
    """
    return send_rider_invitation_email(invitation)