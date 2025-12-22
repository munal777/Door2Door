from django.conf import settings

def _send_approval_email(courier_provider, email, password):
        """Send approval email with login credentials"""
        subject = f"Welcome to Door2Door - Your Account is Approved!"
        message = f"""
Dear {courier_provider.name},

Congratulations! Your courier provider registration has been approved by our admin team.

Your account is now active and ready to operate. Below are your login credentials:

Email: {email}
Temporary Password: {password}

Please log in to your account and change your password immediately for security purposes.

You can now:
- Add staff members and operations team
- Register riders for deliveries
- Start managing orders

Login URL: {getattr(settings, 'FRONTEND_URL', 'http://localhost:3000')}/login

If you have any questions, please don't hesitate to contact our support team.

Best regards,
Door2Door Team
        """

def _send_rejection_email(self, courier_provider, rejection_reason):
        """Send rejection notification email"""
        subject = "Door2Door - Registration Update Required"
        message = f"""
Dear {courier_provider.name},

Thank you for your interest in Door2Door platform.

After reviewing your registration documents, we need some additional information or corrections:

Reason for Review:
{rejection_reason}

Please review the feedback above and resubmit your application with the corrected documents.

If you have any questions, please contact our support team.

Best regards,
Door2Door Team
        """

