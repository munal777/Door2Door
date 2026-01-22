from django.core.mail import EmailMultiAlternatives
from django.conf import settings


def send_provider_approval_email(courier_provider, admin_email, admin_password):
    """
    Send approval email to courier provider with admin credentials.
    """
    subject = f'Congratulations! Your {courier_provider.name} Registration is Approved'
    
    # HTML email template
    html_message = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body {{
                font-family: Arial, sans-serif;
                line-height: 1.6;
                color: #333;
                max-width: 600px;
                margin: 0 auto;
                padding: 20px;
            }}
            .header {{
                background-color: #4CAF50;
                color: white;
                padding: 20px;
                text-align: center;
                border-radius: 5px 5px 0 0;
            }}
            .content {{
                background-color: #f9f9f9;
                padding: 30px;
                border: 1px solid #ddd;
            }}
            .credentials {{
                background-color: #fff;
                padding: 20px;
                margin: 20px 0;
                border-left: 4px solid #4CAF50;
                border-radius: 4px;
            }}
            .credential-item {{
                margin: 10px 0;
            }}
            .credential-label {{
                font-weight: bold;
                color: #555;
            }}
            .credential-value {{
                font-family: monospace;
                background-color: #f4f4f4;
                padding: 5px 10px;
                border-radius: 3px;
                display: inline-block;
                margin-top: 5px;
            }}
            .warning {{
                background-color: #fff3cd;
                border-left: 4px solid #ffc107;
                padding: 15px;
                margin: 20px 0;
                border-radius: 4px;
            }}
            .footer {{
                text-align: center;
                padding: 20px;
                color: #777;
                font-size: 12px;
            }}
        </style>
    </head>
    <body>
        <div class="header">
            <h1>Registration Approved!</h1>
        </div>
        <div class="content">
            <p>Dear {courier_provider.name} Team,</p>
            
            <p>We are pleased to inform you that your courier provider registration for 
            <strong>{courier_provider.name}</strong> has been approved!</p>
            
            <p>You can now access your courier admin dashboard and start managing your delivery operations.</p>
            
            <div class="credentials">
                <h3>Your Admin Login Credentials</h3>
                <div class="credential-item">
                    <div class="credential-label">Email:</div>
                    <div class="credential-value">{admin_email}</div>
                </div>
                <div class="credential-item">
                    <div class="credential-label">Temporary Password:</div>
                    <div class="credential-value">{admin_password}</div>
                </div>
            </div>
            
            <div class="warning">
                <strong>Important Security Notice:</strong>
                <ul>
                    <li>Please change your password immediately after your first login</li>
                    <li>Do not share your credentials with anyone</li>
                    <li>Keep your credentials secure</li>
                </ul>
            </div>
            
            <h3>Next Steps:</h3>
            <ol>
                <li>Log in to your admin dashboard using the credentials above</li>
                <li>Complete your company profile</li>
                <li>Generate registration keys for your riders</li>
                <li>Start onboarding your delivery riders</li>
            </ol>
            
            <p style="margin-top: 30px;">If you have any questions or need assistance, please contact our support team.</p>
            
            <p>Welcome to Door2Door! We look forward to a successful partnership.</p>
            
            <p>Best regards,<br>
            <strong>Door2Door Team</strong></p>
        </div>
        <div class="footer">
            <p>This is an automated message from Door2Door.</p>
            <p>&copy; 2026 Door2Door. All rights reserved.</p>
        </div>
    </body>
    </html>
    """
    
    # Plain text version (fallback)
    plain_message = f"""
    Congratulations! Your {courier_provider.name} Registration is Approved
    
    Dear {courier_provider.name} Team,
    
    We are pleased to inform you that your courier provider registration for {courier_provider.name} has been approved!
    
    Your Admin Login Credentials:
    Email: {admin_email}
    Temporary Password: {admin_password}
    
    IMPORTANT SECURITY NOTICE:
    - Please change your password immediately after your first login
    - Do not share your credentials with anyone
    - Keep your credentials secure
    
    Next Steps:
    1. Log in to your admin dashboard using the credentials above
    2. Complete your company profile
    3. Generate registration keys for your riders
    4. Start onboarding your delivery riders
    
    If you have any questions or need assistance, please contact our support team.
    
    Welcome to Door2Door! We look forward to a successful partnership.
    
    Best regards,
    Door2Door Team
    
    ---
    This is an automated message from Door2Door.
    """
    
    try:
        email = EmailMultiAlternatives(
            subject=subject,
            body=plain_message,
            from_email=settings.EMAIL_HOST_USER,
            to=[courier_provider.company_email],
        )
        email.attach_alternative(html_message, "text/html")
        email.send(fail_silently=False)
        return True
    except Exception as e:
        # Log the error (you can add proper logging here)
        print(f"Error sending approval email: {str(e)}")
        return False


def send_provider_rejection_email(courier_provider, rejection_reason):
    """
    Send rejection email to courier provider with reason.
    """
    subject = f'Update on Your {courier_provider.name} Registration'
    
    # HTML email template
    html_message = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body {{
                font-family: Arial, sans-serif;
                line-height: 1.6;
                color: #333;
                max-width: 600px;
                margin: 0 auto;
                padding: 20px;
            }}
            .header {{
                background-color: #dc3545;
                color: white;
                padding: 20px;
                text-align: center;
                border-radius: 5px 5px 0 0;
            }}
            .content {{
                background-color: #f9f9f9;
                padding: 30px;
                border: 1px solid #ddd;
            }}
            .reason-box {{
                background-color: #fff;
                padding: 20px;
                margin: 20px 0;
                border-left: 4px solid #dc3545;
                border-radius: 4px;
            }}
            .info-box {{
                background-color: #d1ecf1;
                border-left: 4px solid #17a2b8;
                padding: 15px;
                margin: 20px 0;
                border-radius: 4px;
            }}
            .footer {{
                text-align: center;
                padding: 20px;
                color: #777;
                font-size: 12px;
            }}
        </style>
    </head>
    <body>
        <div class="header">
            <h1>Registration Status Update</h1>
        </div>
        <div class="content">
            <p>Dear {courier_provider.contact_person_name},</p>
            
            <p>Thank you for your interest in joining Door2Door as a courier provider.</p>
            
            <p>After careful review of your application for <strong>{courier_provider.name}</strong>, 
            we regret to inform you that we are unable to approve your registration at this time.</p>
            
            <div class="reason-box">
                <h3>Reason for Rejection:</h3>
                <p>{rejection_reason}</p>
            </div>
            
            <div class="info-box">
                <h3>What You Can Do:</h3>
                <ul>
                    <li>Review the rejection reason carefully</li>
                    <li>Address the mentioned issues</li>
                    <li>Reapply once you've made the necessary improvements</li>
                    <li>Contact our support team if you need clarification</li>
                </ul>
            </div>
            
            <p>We appreciate your understanding and encourage you to reapply once you've addressed the concerns mentioned above.</p>
            
            <p style="margin-top: 30px;">If you have any questions or would like to discuss this decision, 
            please contact our support team at support@door2door.com</p>
            
            <p>Thank you for your interest in Door2Door.</p>
            
            <p>Best regards,<br>
            <strong>Door2Door Team</strong></p>
        </div>
        <div class="footer">
            <p>This is an automated message from Door2Door.</p>
            <p>Support: support@door2door.com</p>
            <p>&copy; 2026 Door2Door. All rights reserved.</p>
        </div>
    </body>
    </html>
    """
    
    # Plain text version (fallback)
    plain_message = f"""
    Registration Status Update
    
    Dear {courier_provider.contact_person_name},
    
    Thank you for your interest in joining Door2Door as a courier provider.
    
    After careful review of your application for {courier_provider.name}, we regret to inform you that we are unable to approve your registration at this time.
    
    Reason for Rejection:
    {rejection_reason}
    
    What You Can Do:
    - Review the rejection reason carefully
    - Address the mentioned issues
    - Reapply once you've made the necessary improvements
    - Contact our support team if you need clarification
    
    We appreciate your understanding and encourage you to reapply once you've addressed the concerns mentioned above.
    
    If you have any questions or would like to discuss this decision, please contact our support team at support@door2door.com
    
    Thank you for your interest in Door2Door.
    
    Best regards,
    Door2Door Team
    
    ---
    This is an automated message from Door2Door.
    Support: support@door2door.com
    """
    
    try:
        email = EmailMultiAlternatives(
            subject=subject,
            body=plain_message,
            from_email=settings.EMAIL_HOST_USER,
            to=[courier_provider.company_email],
        )
        email.attach_alternative(html_message, "text/html")
        email.send(fail_silently=False)
        return True
    except Exception as e:
        # Log the error (you can add proper logging here)
        print(f"Error sending rejection email: {str(e)}")
        return False


def send_otp_email_service(email, otp_code):
    """
    Send OTP email for password reset or verification.
    """
    subject = 'Your Door2Door Verification Code'
    
    # HTML email template
    html_message = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body {{
                font-family: Arial, sans-serif;
                line-height: 1.6;
                color: #333;
                max-width: 600px;
                margin: 0 auto;
                padding: 20px;
            }}
            .header {{
                background-color: #007bff;
                color: white;
                padding: 20px;
                text-align: center;
                border-radius: 5px 5px 0 0;
            }}
            .content {{
                background-color: #f9f9f9;
                padding: 30px;
                border: 1px solid #ddd;
            }}
            .otp-box {{
                background-color: #fff;
                padding: 30px;
                margin: 20px 0;
                text-align: center;
                border: 2px dashed #007bff;
                border-radius: 8px;
            }}
            .otp-code {{
                font-size: 36px;
                font-weight: bold;
                color: #007bff;
                letter-spacing: 10px;
                font-family: monospace;
            }}
            .warning {{
                background-color: #fff3cd;
                border-left: 4px solid #ffc107;
                padding: 15px;
                margin: 20px 0;
                border-radius: 4px;
            }}
            .footer {{
                text-align: center;
                padding: 20px;
                color: #777;
                font-size: 12px;
            }}
        </style>
    </head>
    <body>
        <div class="header">
            <h1>🔐 Verification Code</h1>
        </div>
        <div class="content">
            <p>Hello,</p>
            
            <p>You have requested a verification code for your Door2Door account.</p>
            
            <div class="otp-box">
                <p style="margin: 0; color: #666;">Your verification code is:</p>
                <div class="otp-code">{otp_code}</div>
                <p style="margin: 10px 0 0 0; color: #666; font-size: 14px;">Valid for 10 minutes</p>
            </div>
            
            <p>Please enter this code to complete your verification process.</p>
            
            <div class="warning">
                <strong>⚠️ Security Notice:</strong>
                Verification Code</h1>
        </div>
        <div class="content">
            <p>Hello,</p>
            
            <p>You have requested a verification code for your Door2Door account.</p>
            
            <div class="otp-box">
                <p style="margin: 0; color: #666;">Your verification code is:</p>
                <div class="otp-code">{otp_code}</div>
                <p style="margin: 10px 0 0 0; color: #666; font-size: 14px;">Valid for 10 minutes</p>
            </div>
            
            <p>Please enter this code to complete your verification process.</p>
            
            <div class="warning">
                <strong>Security Notice:</strong>
                <ul style="margin: 10px 0;">
                    <li>Never share this code with anyone</li>
                    <li>Door2Door staff will never ask for your OTP</li>
                    <li>This code expires in 10 minutes</li>
                </ul>
            </div>
            
            <p>If you didn't request this code, please ignore this email or contact our support team.</p>
            
            <p>Best regards,<br>
            <strong>Door2Door Team</strong></p>
        </div>
        <div class="footer">
            <p>This is an automated message from Door2Door.</p>
            <p>&copy; 2026 Door2Door. All rights reserved.</p>
        </div>
    </body>
    </html>
    """
    
    # Plain text version (fallback)
    plain_message = f"""
    Door2Door - Verification Code
    
    Hello,
    
    You have requested a verification code for your Door2Door account.
    
    Your verification code is: {otp_code}
    
    This code is valid for 10 minutes.
    
    Please enter this code to complete your verification process.
    
    SECURITY NOTICE:
    - Never share this code with anyone
    - Door2Door staff will never ask for your OTP
    - This code expires in 10 minutes
    
    If you didn't request this code, please ignore this email or contact our support team.
    
    Best regards,
    Door2Door Team
    
    ---
    This is an automated message from Door2Door.
    """
    
    try:
        email_message = EmailMultiAlternatives(
            subject=subject,
            body=plain_message,
            from_email=settings.EMAIL_HOST_USER,
            to=[email],
        )
        email_message.attach_alternative(html_message, "text/html")
        email_message.send(fail_silently=False)
        return True
    except Exception as e:
        # Log the error (you can add proper logging here)
        print(f"Error sending OTP email: {str(e)}")
        return False


def send_rider_invitation_email(invitation):
    """
    Send invitation email to rider with registration link.
    The invitation is valid for 72 hours.
    
    Args:
        invitation: RiderInvitation model instance
    
    Returns:
        bool: True if email sent successfully, False otherwise
    """
    # Build the registration URL with the invitation token
    # You should replace this with your actual frontend URL
    frontend_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:3000')
    registration_url = f"{frontend_url}/rider/register?token={invitation.invitation_token}"
    
    subject = f'Invitation to Join {invitation.courier_provider.name} as a Rider'
    
    # Calculate time remaining in hours
    time_remaining_hours = round(invitation.time_remaining.total_seconds() / 3600)
    
    # HTML email template
    html_message = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body {{
                font-family: Arial, sans-serif;
                line-height: 1.6;
                color: #333;
                max-width: 600px;
                margin: 0 auto;
                padding: 20px;
            }}
            .header {{
                background-color: #2196F3;
                color: white;
                padding: 20px;
                text-align: center;
                border-radius: 5px 5px 0 0;
            }}
            .content {{
                background-color: #f9f9f9;
                padding: 30px;
                border: 1px solid #ddd;
            }}
            .invitation-box {{
                background-color: #fff;
                padding: 20px;
                margin: 20px 0;
                border-left: 4px solid #2196F3;
                border-radius: 4px;
            }}
            .button {{
                display: inline-block;
                padding: 15px 30px;
                background-color: #2196F3;
                color: white;
                text-decoration: none;
                border-radius: 5px;
                margin: 20px 0;
                font-weight: bold;
            }}
            .button:hover {{
                background-color: #1976D2;
            }}
            .info-box {{
                background-color: #E3F2FD;
                border-left: 4px solid #2196F3;
                padding: 15px;
                margin: 20px 0;
                border-radius: 4px;
            }}
            .warning {{
                background-color: #FFF3CD;
                border-left: 4px solid #FFC107;
                padding: 15px;
                margin: 20px 0;
                border-radius: 4px;
            }}
            .footer {{
                text-align: center;
                padding: 20px;
                color: #777;
                font-size: 12px;
            }}
            .company-info {{
                margin: 15px 0;
            }}
            .company-name {{
                font-size: 20px;
                font-weight: bold;
                color: #2196F3;
            }}
        </style>
    </head>
    <body>
        <div class="header">
            <h1>🚀 You're Invited!</h1>
        </div>
        <div class="content">
            <p>Hello,</p>
            
            <div class="invitation-box">
                <p>You have been invited to join <span class="company-name">{invitation.courier_provider.name}</span> 
                as a delivery rider on the Door2Door platform!</p>
                
                <div class="company-info">
                    <strong>Company Details:</strong><br>
                    <strong>Name:</strong> {invitation.courier_provider.name}<br>
                    <strong>Location:</strong> {invitation.courier_provider.city}, {invitation.courier_provider.state}
                </div>
            </div>
            
            <div class="info-box">
                <strong>⏰ Time Sensitive:</strong><br>
                This invitation is valid for <strong>{time_remaining_hours} hours</strong>.<br>
                Expires at: <strong>{invitation.expires_at.strftime('%B %d, %Y at %I:%M %p')}</strong>
            </div>
            
            <p>To accept this invitation and complete your registration, click the button below:</p>
            
            <div style="text-align: center;">
                <a href="{registration_url}" class="button">Complete Registration</a>
            </div>
            
            <p style="font-size: 12px; color: #666;">
                Or copy and paste this link into your browser:<br>
                <a href="{registration_url}">{registration_url}</a>
            </p>
            
            <div class="warning">
                <strong>Important Information:</strong>
                <ul>
                    <li>This invitation link is unique to you and should not be shared</li>
                    <li>You'll need to provide your personal details and vehicle information</li>
                    <li>You may need to upload verification documents (driving license, ID proof)</li>
                    <li>Your registration will be reviewed before activation</li>
                </ul>
            </div>
            
            <h3>What You'll Need:</h3>
            <ol>
                <li>Valid email address and phone number</li>
                <li>Personal information (name, date of birth, emergency contact)</li>
                <li>Vehicle information (type, registration number)</li>
                <li>Driving license and ID proof documents</li>
            </ol>
            
            <p style="margin-top: 30px;">If you did not expect this invitation or have any questions, 
            please contact {invitation.courier_provider.name} directly at 
            <a href="mailto:{invitation.courier_provider.company_email}">{invitation.courier_provider.company_email}</a> 
            or call {invitation.courier_provider.company_phone}.</p>
            
            <p>We look forward to having you on board!</p>
            
            <p>Best regards,<br>
            <strong>Door2Door Team</strong><br>
            on behalf of <strong>{invitation.courier_provider.name}</strong></p>
        </div>
        <div class="footer">
            <p>This is an automated invitation from Door2Door.</p>
            <p>&copy; 2026 Door2Door. All rights reserved.</p>
        </div>
    </body>
    </html>
    """
    
    # Plain text version (fallback)
    plain_message = f"""
    You're Invited to Join {invitation.courier_provider.name}!
    
    Hello,
    
    You have been invited to join {invitation.courier_provider.name} as a delivery rider on the Door2Door platform!
    
    Company Details:
    Name: {invitation.courier_provider.name}
    Location: {invitation.courier_provider.city}, {invitation.courier_provider.state}
    
    TIME SENSITIVE:
    This invitation is valid for {time_remaining_hours} hours.
    Expires at: {invitation.expires_at.strftime('%B %d, %Y at %I:%M %p')}
    
    To accept this invitation and complete your registration, visit:
    {registration_url}
    
    Important Information:
    - This invitation link is unique to you and should not be shared
    - You'll need to provide your personal details and vehicle information
    - You may need to upload verification documents (driving license, ID proof)
    - Your registration will be reviewed before activation
    
    What You'll Need:
    1. Valid email address and phone number
    2. Personal information (name, date of birth, emergency contact)
    3. Vehicle information (type, registration number)
    4. Driving license and ID proof documents
    
    If you did not expect this invitation or have any questions, please contact 
    {invitation.courier_provider.name} directly at {invitation.courier_provider.company_email} 
    or call {invitation.courier_provider.company_phone}.
    
    We look forward to having you on board!
    
    Best regards,
    Door2Door Team
    on behalf of {invitation.courier_provider.name}
    
    ---
    This is an automated invitation from Door2Door.
    """
    
    try:
        email = EmailMultiAlternatives(
            subject=subject,
            body=plain_message,
            from_email=settings.EMAIL_HOST_USER,
            to=[invitation.rider_email],
        )
        email.attach_alternative(html_message, "text/html")
        email.send(fail_silently=False)
        return True
    except Exception as e:
        # Log the error (you can add proper logging here)
        print(f"Error sending rider invitation email: {str(e)}")
        return False
