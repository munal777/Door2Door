from django.tasks import task
from accounts.services import (
    send_provider_approval_email,
    send_provider_rejection_email,
    send_otp_email_service,
)


@task(queue_name="courier_onboarding")
def send_approval_email(courier, email, password):
    """
    Async task to send approval email to courier provider.
    """
    return send_provider_approval_email(courier, email, password)


@task(queue_name="courier_onboarding")
def send_rejection_email(courier, rejection_reason):
    """
    Async task to send rejection email to courier provider.
    """
    return send_provider_rejection_email(courier, rejection_reason)


@task(queue_name="otp")
def send_otp_email(email, otp_code):
    """
    Async task to send OTP email for verification.
    """
    return send_otp_email_service(email, otp_code)