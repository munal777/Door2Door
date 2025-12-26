# Rider Registration System Documentation

## Overview
This system implements a secure rider registration process where riders must use a unique registration key provided by their courier company. This ensures riders are properly linked to their respective courier companies during registration.

## Features Implemented

### 1. Courier Provider Registration Key System

#### Model Changes (`accounts/models/provider.py`)
- Added `rider_registration_key` field to `CourierProvider` model
  - Unique 12-character alphanumeric key
  - Generated using secure random string generation
  - Indexed for fast lookups

#### Key Management Methods:
```python
courier.generate_rider_registration_key()  # Generate new key
courier.regenerate_rider_registration_key()  # Regenerate for security
```

### 2. Rider Registration Serializer (`accounts/serializers/rider.py`)

#### `RiderRegistrationSerializer`
Complete rider registration with the following fields:

**Required Fields:**
- `registration_key` - Courier company registration key
- `email` - Rider's email (must be unique)
- `password` - Minimum 8 characters
- `password_confirm` - Must match password
- `phone_number` - Contact number (must be unique)
- `full_name` - Rider's full legal name
- `license_number` - Driving license number
- `vehicle_type` - Type of vehicle (bike, scooter, car, etc.)
- `vehicle_number` - Vehicle registration number (must be unique)

**Optional Fields:**
- `date_of_birth` - Must be 18+ years old
- `emergency_contact_name`
- `emergency_contact_phone`
- `id_number` - National ID/Citizenship
- `vehicle_model`
- `vehicle_color`
- `documents` - Array of document uploads

#### Validations:
1. **Registration Key Validation**
   - Checks if key exists and is active
   - Verifies courier hasn't reached max rider capacity
   
2. **Email & Phone Validation**
   - Ensures no duplicate accounts
   
3. **Age Validation**
   - Riders must be 18-70 years old
   
4. **Vehicle Validation**
   - Vehicle numbers must be unique

#### `RiderDetailSerializer`
Used for viewing/updating rider profiles with read-only company info.

### 3. Rider Registration API Views (`accounts/views/rider.py`)

#### `RiderRegistrationView`
- **Endpoint:** `POST /api/accounts/riders/register/`
- **Permission:** AllowAny (public registration)
- **Process:**
  1. Validates registration key
  2. Creates user account
  3. Creates rider profile
  4. Links rider to courier company
  5. Uploads documents (if provided)

**Example Request:**
```json
{
  "registration_key": "ABC123XYZ456",
  "email": "rider@example.com",
  "password": "SecurePass123",
  "password_confirm": "SecurePass123",
  "phone_number": "+9771234567890",
  "full_name": "John Doe",
  "date_of_birth": "1995-05-15",
  "license_number": "DL12345",
  "vehicle_type": "bike",
  "vehicle_number": "BA-1-PA-1234",
  "vehicle_model": "Honda CB150",
  "vehicle_color": "Red",
  "emergency_contact_name": "Jane Doe",
  "emergency_contact_phone": "+9771234567891"
}
```

**Example Response:**
```json
{
  "id": 1,
  "user": {
    "id": 10,
    "email": "rider@example.com",
    "phone_number": "+9771234567890"
  },
  "company": {
    "id": 5,
    "name": "Fast Delivery Co."
  },
  "full_name": "John Doe",
  "operational_status": "pending_documents",
  "vehicle_type": "bike",
  "vehicle_number": "BA-1-PA-1234",
  "created_at": "2025-12-26T10:30:00Z",
  "message": "Rider registration successful. Your account is pending document verification."
}
```

#### `validate_registration_key`
- **Endpoint:** `POST /api/accounts/riders/validate-key/`
- **Permission:** AllowAny
- **Purpose:** Pre-validate registration key before form submission

**Example Request:**
```json
{
  "registration_key": "ABC123XYZ456"
}
```

**Example Response:**
```json
{
  "valid": true,
  "courier_name": "Fast Delivery Co.",
  "courier_city": "Kathmandu",
  "can_register": true,
  "riders_count": 15,
  "max_riders": 50,
  "message": "Valid registration key"
}
```

#### `RiderProfileView`
- **Endpoint:** 
  - `GET /api/accounts/riders/profile/` - View profile
  - `PATCH /api/accounts/riders/profile/` - Update profile
- **Permission:** IsAuthenticated (rider only)
- **Updatable Fields:** emergency contacts, vehicle model/color

#### `update_availability_status`
- **Endpoint:** `POST /api/accounts/riders/availability/`
- **Permission:** IsAuthenticated (rider only)
- **Status Options:** available, busy, offline
- **Requirement:** Rider must have active operational status

### 4. Courier Key Management API (`accounts/views/courier_key.py`)

#### `manage_rider_registration_key`
- **Endpoint:** `/api/accounts/provider/registration-key/`
- **Methods:** GET, POST
- **Permission:** IsAuthenticated (courier owner/admin)

**GET - Retrieve Current Key:**
```json
{
  "has_key": true,
  "registration_key": "ABC123XYZ456",
  "active_riders": 15,
  "max_riders": 50,
  "can_accept_riders": true
}
```

**POST - Generate/Regenerate Key:**
```json
// Request
{
  "action": "regenerate"  // or "generate"
}

// Response
{
  "message": "Registration key generated successfully",
  "registration_key": "XYZ789ABC123",
  "active_riders": 15,
  "max_riders": 50,
  "can_accept_riders": true,
  "warning": "Share this key only with authorized riders. Keep it secure."
}
```

## URL Configuration

All endpoints are prefixed with `/api/accounts/`

```python
# Rider Endpoints
POST   /api/accounts/riders/register/          # Register new rider
POST   /api/accounts/riders/validate-key/      # Validate registration key
GET    /api/accounts/riders/profile/           # View rider profile
PATCH  /api/accounts/riders/profile/           # Update rider profile
POST   /api/accounts/riders/availability/      # Update availability status

# Courier Endpoints
GET    /api/accounts/provider/registration-key/  # Get registration key
POST   /api/accounts/provider/registration-key/  # Generate/regenerate key
```

## Database Migration

After implementing these changes, run:
```bash
python manage.py makemigrations accounts
python manage.py migrate
```

## Security Considerations

1. **Registration Keys:**
   - 12-character alphanumeric (excludes ambiguous characters: 0, O, 1, I)
   - Unique across all courier providers
   - Can be regenerated for security

2. **Password Requirements:**
   - Minimum 8 characters
   - Confirmation required during registration

3. **Access Control:**
   - Rider registration is public (AllowAny)
   - Profile access requires authentication
   - Availability updates require active operational status

## Workflow

### For Courier Companies:
1. Register as courier provider
2. Get approved by admin
3. Generate rider registration key via API
4. Share key with prospective riders
5. Regenerate key periodically for security

### For Riders:
1. Obtain registration key from courier company
2. Validate key (optional but recommended)
3. Register with complete details
4. Wait for document verification
5. Once approved, update availability status
6. Start accepting deliveries

## Status Flow

### Operational Status:
- `pending_documents` - Initial state after registration
- `under_review` - Documents submitted, awaiting verification
- `active` - Verified and can accept deliveries
- `suspended` - Temporarily blocked
- `inactive` - Permanently disabled

### Availability Status (for active riders):
- `available` - Ready to accept deliveries
- `busy` - Currently on delivery
- `offline` - Not accepting deliveries

## Error Handling

The system provides comprehensive error messages for:
- Invalid registration keys
- Duplicate email/phone/vehicle numbers
- Age restrictions
- Courier capacity limits
- Validation failures

## Next Steps

1. **Document Verification System:**
   - Upload documents during/after registration
   - Admin review and approval process

2. **Notification System:**
   - Email verification
   - Registration confirmation
   - Approval notifications

3. **Admin Dashboard:**
   - View pending riders
   - Approve/reject registrations
   - Manage operational status

4. **Analytics:**
   - Track registration completion rates
   - Monitor courier capacity utilization
