# Accounts Models Refactor - Summary

## Overview
This document explains the refactored accounts models for the Door2Door courier SaaS platform. The refactor focuses on creating a clean, scalable, multi-tenant architecture with proper document verification workflows.

---

## File Structure

```
accounts/models/
├── __init__.py           # Model exports
├── managers.py           # UserManager for custom user creation
├── user.py              # Base User model (authentication)
├── document.py          # DocumentVerification model
├── provider.py          # CourierProvider & CourierStaff models
├── rider.py             # Rider model
└── consumer.py          # Address model
```

---

## Models Overview

### 1. **User Model** (`user.py`)
**Purpose**: Base authentication model for all user types

**User Types**:
- `CONSUMER` - Regular app users requesting parcel delivery
- `COURIER_COMPANY_ADMIN` - Primary admin of a courier company
- `COURIER_OPERATIONS` - Operations staff with limited permissions
- `RIDER` - Delivery personnel
- `SYSTEM_ADMIN` - Platform administrator (manages approvals)

**Key Features**:
- Custom authentication using email (not username)
- Role-based user type system
- Email verification flag
- Helper properties: `full_name`, `is_courier_staff`
- Database indexes on email and user_type for performance

**Fields**:
- `email` - Unique email for authentication
- `first_name`, `last_name` - User names
- `phone_number` - Contact phone
- `user_type` - Role in the system
- `is_active`, `is_verified`, `is_staff` - Status flags
- `created_at`, `updated_at` - Timestamps

---

### 2. **DocumentVerification Model** (`document.py`)
**Purpose**: Generic document verification system for compliance

**Document Types**:
- **Company Documents**: PAN/VAT, Registration, Business License, Tax Clearance
- **Rider Documents**: Driving License, ID Proof, Vehicle Registration, Vehicle Insurance, Photo

**Verification Workflow**:
1. User/Company uploads document
2. Status: `PENDING` (default)
3. System Admin reviews document
4. Status changes to: `APPROVED` or `REJECTED` (with reason)
5. Can expire over time: `EXPIRED`

**Key Features**:
- Generic entity linking (works for both CourierProvider and Rider)
- Stores document metadata (number, issue date, expiry date)
- Tracks who verified and when
- Helper methods: `approve()`, `reject()`, `is_approved`, `is_expired`

**Fields**:
- `document_type` - Type from predefined choices
- `document_number` - License/registration number
- `uploaded_file` - File path to uploaded document
- `entity_type` - "courier_provider" or "rider"
- `entity_id` - ID of associated entity
- `status` - Current verification status
- `verified_by` - System Admin who verified
- `verified_at` - Verification timestamp
- `rejection_reason` - Why rejected (if applicable)
- `issue_date`, `expiry_date` - Document validity

---

### 3. **CourierProvider Model** (`provider.py`)
**Purpose**: Represents a courier company (SaaS client)

**Verification Statuses**:
- `PENDING` - Awaiting document verification
- `APPROVED` - Verified and can operate
- `REJECTED` - Registration denied
- `SUSPENDED` - Temporarily suspended

**Key Features**:
- Multi-tenant architecture (each company is isolated)
- Document verification required before operation
- Subscription-based rider limits (`max_riders`)
- Commission rate configuration
- Helper properties: `is_verified`, `can_operate`
- Helper methods: `get_active_riders_count()`, `can_add_rider()`

**Fields**:
- `name`, `company_email`, `company_phone` - Company identity
- `registration_number` - Unique government registration
- `pan_vat_number` - Tax identification
- `address_line`, `city`, `state`, `postal_code`, `country` - Address
- `status` - Verification status
- `verified_by`, `verified_at` - Verification tracking
- `is_active` - Operational status
- `commission_rate` - Platform commission %
- `max_riders` - Subscription limit
- `logo`, `website`, `description` - Branding

---

### 4. **CourierStaff Model** (`provider.py`)
**Purpose**: Staff members of courier companies

**Staff Roles**:
- `ADMIN` - Full access to all operations
- `OPERATIONS` - Limited role-based access

**Permissions** (for Operations staff):
- `can_manage_riders` - Add/edit/remove riders
- `can_manage_orders` - View and manage orders
- `can_view_analytics` - Access reports and analytics
- `can_manage_billing` - View financial information
- `can_manage_settings` - Modify company settings

**Key Features**:
- OneToOne with User model
- Belongs to exactly one courier company
- Role-based permission system
- Admins have all permissions automatically
- Helper properties: `is_admin`
- Helper method: `has_permission(permission_name)`

**Fields**:
- `user` - Link to User account
- `company` - Courier company they work for
- `role` - Admin or Operations
- `can_manage_*` - Individual permissions
- `is_active` - Employment status
- `designation` - Job title

---

### 5. **Rider Model** (`rider.py`)
**Purpose**: Delivery personnel under courier companies

**Verification Statuses**:
- `PENDING` - Awaiting document approval
- `APPROVED` - Verified and can deliver
- `REJECTED` - Registration denied
- `SUSPENDED` - Temporarily suspended

**Availability Statuses**:
- `AVAILABLE` - Ready to accept orders
- `BUSY` - Currently on delivery
- `OFFLINE` - Not available

**Vehicle Types**:
- Motorcycle/Bike, Scooter, Bicycle, Car, Van, Truck

**Key Features**:
- MUST be linked to a courier company
- Real-time GPS location tracking
- Availability management
- Performance metrics (ratings, deliveries)
- Document verification required
- Helper properties: `is_verified`, `is_available`, `can_accept_orders`, `all_documents_approved`
- Helper methods: `update_location()`, `set_availability()`, `update_rating()`, `get_documents()`

**Fields**:
- `user`, `company` - Relationships
- `full_name`, `date_of_birth` - Personal info
- `emergency_contact_name`, `emergency_contact_phone` - Emergency contact
- `license_number`, `id_number` - Document identifiers
- `vehicle_type`, `vehicle_number`, `vehicle_model`, `vehicle_color` - Vehicle info
- `status` - Verification status
- `verified_by`, `verified_at` - Verification tracking
- `availability_status` - Current availability
- `current_latitude`, `current_longitude`, `last_location_update` - GPS tracking
- `average_rating`, `total_ratings`, `completed_deliveries` - Performance
- `profile_photo` - Profile image

---

### 6. **Address Model** (`consumer.py`)
**Purpose**: Saved addresses for users (primarily consumers)

**Address Types**:
- `HOME` - Home address
- `WORK` - Work/office address
- `OTHER` - Custom address

**Key Features**:
- Multiple addresses per user
- GPS coordinates for precise location
- Default address marking (only one per user)
- Custom labels for personalization
- Auto-save ensures single default address
- Helper properties: `display_name`, `full_address`

**Fields**:
- `user` - Address owner
- `label` - Address category
- `custom_label` - Custom name
- `address_line`, `landmark`, `city`, `state`, `postal_code` - Address details
- `latitude`, `longitude` - GPS coordinates
- `is_default` - Default address flag

---

## Registration Flows

### Consumer Registration
1. User registers with email/password
2. Email verification (optional but recommended)
3. Can immediately use the app
4. **No document verification required**

### Courier Company Registration
1. Company registers with business details
2. Submits required documents:
   - Company Registration Certificate
   - PAN/VAT Number
   - Business License
   - Tax Clearance (if required)
3. Documents stored in `DocumentVerification` with status `PENDING`
4. System Admin reviews documents
5. Status changes to `APPROVED` or `REJECTED`
6. Once approved, company can add staff and riders

### Courier Staff Addition
1. Courier Admin creates staff account
2. Assigns role: Admin or Operations
3. Sets granular permissions (for Operations)
4. Staff can log in and access based on permissions

### Rider Registration
1. Rider registers under a specific courier company
2. Submits required documents:
   - Driving License
   - National ID/Citizenship
   - Vehicle Registration
   - Vehicle Insurance
   - Profile Photo
3. Documents stored in `DocumentVerification` with status `PENDING`
4. System Admin reviews documents
5. Status changes to `APPROVED` or `REJECTED`
6. Once approved, rider can accept deliveries

---

## Database Relationships

```
User (1) ←→ (0..1) Rider
User (1) ←→ (0..1) CourierStaff
User (1) ←→ (0..*) Address

CourierProvider (1) ←→ (0..*) CourierStaff
CourierProvider (1) ←→ (0..*) Rider

DocumentVerification (*..*) ← (1) CourierProvider [via entity_type/entity_id]
DocumentVerification (*..*) ← (1) Rider [via entity_type/entity_id]

User (System Admin) ←→ (0..*) DocumentVerification [verified_by]
User (System Admin) ←→ (0..*) CourierProvider [verified_by]
User (System Admin) ←→ (0..*) Rider [verified_by]
```

---

## Key Design Decisions

### 1. **User Type Enum vs Role Tables**
- Used Django TextChoices for simplicity
- Sufficient for fixed user types
- Easy to query and filter

### 2. **Generic Document Verification**
- Single model for all document types
- Reduces code duplication
- Flexible for future document types
- Uses entity_type/entity_id pattern (simplified generic relationship)

### 3. **Courier Company as Core Tenant**
- Everything revolves around CourierProvider
- Riders MUST belong to a company
- Staff MUST belong to a company
- Ensures proper multi-tenancy

### 4. **Role-Based Permissions**
- Granular permissions for operations staff
- Admins automatically get all permissions
- Flexible for future permission additions

### 5. **Separate Profile Models**
- User model only handles authentication
- Profile data in separate models (Rider, CourierStaff)
- Better organization and query optimization

---

## Database Indexes

Performance optimizations through strategic indexes:

- **User**: `email`, `user_type`
- **DocumentVerification**: `entity_type + entity_id`, `status`, `document_type`
- **CourierProvider**: `registration_number`, `status`
- **CourierStaff**: `company + role`
- **Rider**: `company + status`, `availability_status`, `vehicle_number`
- **Address**: `user + is_default`

---

## Migration Notes

When running migrations:

```bash
# Activate virtual environment
source door2door-env/Scripts/activate

# Make migrations
python manage.py makemigrations accounts

# Review migration file before applying
# Check for any data loss warnings

# Apply migrations
python manage.py migrate accounts

# Create superuser (System Admin)
python manage.py createsuperuser
```

**Important**: This is a significant refactor. If you have existing data:
1. Backup your database first
2. Consider writing data migration scripts
3. Update user_type values to new enum values
4. Migrate existing documents to DocumentVerification model

---

## Next Steps

After models are in place:

1. **Update Admin Panel** (`accounts/admin.py`)
   - Register new models
   - Create proper list displays and filters
   - Add document approval actions

2. **Create Serializers** (`accounts/serializers/`)
   - Registration serializers for each user type
   - Document upload serializers
   - Profile serializers

3. **Create Views** (`accounts/views/`)
   - Registration endpoints
   - Document upload endpoints
   - Profile management endpoints
   - Admin approval endpoints

4. **Update URLs** (`accounts/urls.py`)
   - Define API routes
   - Organize by user type

5. **Add Permissions** (custom permission classes)
   - IsSystemAdmin
   - IsCourierAdmin
   - IsRider
   - HasCourierPermission

6. **Write Tests**
   - Model tests
   - Registration flow tests
   - Permission tests

---

## API Endpoint Suggestions

```
# Authentication
POST   /api/accounts/register/consumer/
POST   /api/accounts/register/company/
POST   /api/accounts/register/rider/
POST   /api/accounts/login/
POST   /api/accounts/logout/
POST   /api/accounts/verify-email/

# Profile Management
GET    /api/accounts/profile/
PATCH  /api/accounts/profile/
GET    /api/accounts/addresses/
POST   /api/accounts/addresses/

# Documents (Riders & Companies)
POST   /api/accounts/documents/upload/
GET    /api/accounts/documents/
GET    /api/accounts/documents/{id}/

# System Admin - Approvals
GET    /api/admin/documents/pending/
POST   /api/admin/documents/{id}/approve/
POST   /api/admin/documents/{id}/reject/
GET    /api/admin/companies/pending/
GET    /api/admin/riders/pending/

# Courier Admin - Staff Management
GET    /api/courier/staff/
POST   /api/courier/staff/
PATCH  /api/courier/staff/{id}/
DELETE /api/courier/staff/{id}/

# Courier Admin - Rider Management
GET    /api/courier/riders/
GET    /api/courier/riders/{id}/
PATCH  /api/courier/riders/{id}/

# Rider - Availability
PATCH  /api/rider/availability/
POST   /api/rider/location/
```

---

## Best Practices Followed

✅ **Clean Architecture**: Separation of concerns with focused models  
✅ **DRY Principle**: Reusable DocumentVerification model  
✅ **Security**: Proper foreign key protections and cascading  
✅ **Performance**: Strategic database indexes  
✅ **Scalability**: Multi-tenant design ready for growth  
✅ **Documentation**: Comprehensive docstrings and help_text  
✅ **Type Safety**: Using TextChoices for enums  
✅ **Validation**: Proper validators on rating fields  
✅ **Auditability**: Tracking who/when for verifications  

---

## Summary

This refactor provides:
- Clean, maintainable code structure
- Proper multi-tenant architecture
- Document verification workflow
- Role-based access control
- Real-time rider tracking capability
- Performance optimization through indexes
- Scalability for future features

All models are focused on accounts and registration only, as requested. Business logic for orders, payments, etc., should be in separate apps.
