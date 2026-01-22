# Rider Invitation System - Implementation Summary

## Overview
Changed the rider registration approach from using a static registration key to an invitation-based system where courier provider admins send time-limited invitation emails to riders.

## Key Changes

### 1. New Model: RiderInvitation
**File:** [accounts/models/invitation.py](accounts/models/invitation.py)

- Created `RiderInvitation` model to store invitation details
- Features:
  - Unique invitation token (64 characters)
  - Associated with CourierProvider
  - Rider email address
  - Status tracking (pending, accepted, expired, revoked)
  - 72-hour expiration period
  - Tracks who sent the invitation and when
  - Auto-generates token and expiration date
  - Helper methods: `is_valid()`, `accept()`, `revoke()`

### 2. Invitation Serializers
**File:** [accounts/serializers/invitation.py](accounts/serializers/invitation.py)

Created four serializers:
- `SendRiderInvitationSerializer`: For provider admins to send invitations
- `RiderInvitationDetailSerializer`: Detailed invitation information
- `RiderInvitationListSerializer`: List view for invitations
- `ValidateInvitationSerializer`: Validate invitation tokens

### 3. Invitation Views
**File:** [accounts/views/invitation.py](accounts/views/invitation.py)

Implemented views for:
- `SendRiderInvitationView`: Send invitation (provider admin only)
- `RiderInvitationListView`: List all invitations for a provider
- `RiderInvitationDetailView`: Get invitation details
- `revoke_invitation`: Revoke a pending invitation
- `resend_invitation`: Resend invitation email
- `validate_invitation`: Validate invitation token (public)

### 4. Updated Rider Registration
**File:** [accounts/serializers/rider.py](accounts/serializers/rider.py)

- Changed from `registration_key` to `invitation_token`
- Updated validation to check invitation validity
- Verifies email matches invitation
- Marks invitation as accepted after successful registration

**File:** [accounts/views/rider.py](accounts/views/rider.py)

- Updated `RiderRegistrationView` documentation
- Replaced `validate_registration_key` with `validate_invitation_token`
- Enhanced validation to include invitation status checks

### 5. Email Service
**File:** [accounts/services/email_service.py](accounts/services/email_service.py)

- Added `send_rider_invitation_email()` function
- Sends HTML email with:
  - Registration link with invitation token
  - Courier company details
  - Expiration time (72 hours)
  - Required documents list
  - Contact information

### 6. Permissions
**File:** [accounts/permissions.py](accounts/permissions.py)

- Created `IsProviderAdmin` permission class
- Ensures only courier provider admins can send invitations

### 7. URL Configuration
**File:** [accounts/urls.py](accounts/urls.py)

Added new endpoints:
- `POST /api/accounts/invitations/send/` - Send invitation
- `GET /api/accounts/invitations/` - List invitations
- `GET /api/accounts/invitations/<id>/` - Get invitation details
- `POST /api/accounts/invitations/<id>/revoke/` - Revoke invitation
- `POST /api/accounts/invitations/<id>/resend/` - Resend invitation
- `POST /api/accounts/invitations/validate/` - Validate invitation token
- `POST /api/accounts/riders/validate-invitation/` - Validate for rider registration

### 8. Model Registration
**File:** [accounts/models/__init__.py](accounts/models/__init__.py)

- Added `RiderInvitation` to model exports

## New Workflow

### For Provider Admins:
1. Login to courier CRM dashboard
2. Navigate to rider management
3. Send invitation by providing rider's email
4. System generates unique token and sends email
5. Can view, resend, or revoke invitations

### For Riders:
1. Receive invitation email with registration link
2. Click link (valid for 72 hours)
3. Complete registration form with:
   - Personal details (must match invitation email)
   - Vehicle information
   - Upload required documents
4. System validates invitation and creates rider account
5. Invitation marked as accepted

## Security & Validation

- Invitation tokens are unique 64-character strings
- Tokens expire after 72 hours
- Email must match invitation email
- Checks courier capacity before allowing registration
- Only pending invitations can be used
- Provider must be active
- Validates invitation status (pending/accepted/expired/revoked)

## Database Migration

After implementing all changes, run:
```bash
python manage.py makemigrations accounts
python manage.py migrate
```

This will create the `rider_invitations` table with proper indexes.

## API Endpoints Summary

### Provider Admin Endpoints (Authentication Required):
- `POST /api/accounts/invitations/send/` - Send invitation to rider
- `GET /api/accounts/invitations/` - List all sent invitations
- `GET /api/accounts/invitations/<id>/` - Get invitation details
- `POST /api/accounts/invitations/<id>/revoke/` - Revoke invitation
- `POST /api/accounts/invitations/<id>/resend/` - Resend invitation email

### Public Endpoints:
- `POST /api/accounts/invitations/validate/` - Validate invitation token
- `POST /api/accounts/riders/validate-invitation/` - Validate for rider registration
- `POST /api/accounts/riders/register/` - Register rider with invitation token

## Benefits of New Approach

1. **Better Control**: Admins explicitly invite riders
2. **Time-Limited**: Invitations expire after 72 hours
3. **Trackable**: All invitations are logged and can be monitored
4. **Revocable**: Can revoke invitations if needed
5. **Secure**: Unique tokens prevent unauthorized registration
6. **Email Verified**: Ensures rider owns the email address
7. **Auditable**: Tracks who invited whom and when

## Configuration Required

Add to settings.py:
```python
FRONTEND_URL = 'http://localhost:3000'  # Your frontend URL
```

This is used to generate the registration link in invitation emails.
