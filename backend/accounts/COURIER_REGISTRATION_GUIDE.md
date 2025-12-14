# Courier Provider Registration & Approval System

## Overview
This system implements a complete workflow for courier provider registration with document verification and automatic user account creation upon approval.

---

## Features

### 1. **Courier Registration**
- Public API endpoint for courier companies to register
- Multiple document uploads during registration
- Initial status: `UNDER_REVIEW`
- Validation of company details and required documents

### 2. **Document Management**
- Support for multiple document types:
  - Company Registration Certificate (Required)
  - PAN/VAT Number (Required)
  - Business License (Optional)
  - Tax Clearance Certificate (Optional)
- File validation (max 5MB, PDF/JPEG/PNG only)
- Document verification tracking

### 3. **Admin Approval Workflow**
- System admins review submitted documents
- Approve or reject with reasons
- Document status tracking (pending → approved/rejected)

### 4. **Automatic User Account Creation**
- Upon approval, system automatically creates admin user account
- Generates secure random password
- User credentials emailed to courier company
- User type: `COURIER_COMPANY_ADMIN`

### 5. **Email Notifications**
- Approval email with login credentials
- Rejection email with feedback
- Console backend for development, SMTP for production

---

## API Endpoints

### 1. Register Courier Provider (Public)
```
POST /api/accounts/providers/register/

Content-Type: multipart/form-data
```

**Request Body:**
```json
{
    "name": "ABC Logistics Pvt. Ltd.",
    "company_email": "contact@abclogistics.com",
    "company_phone": "+9779841234567",
    "registration_number": "REG123456",
    "pan_vat_number": "PAN123456",
    "address_line": "Thamel, Kathmandu",
    "city": "Kathmandu",
    "state": "Bagmati",
    "postal_code": "44600",
    "country": "Nepal",
    "documents": [
        {
            "document_type": "company_registration",
            "document_number": "REG123456",
            "uploaded_file": <file>
        },
        {
            "document_type": "company_pan_vat",
            "document_number": "PAN123456",
            "uploaded_file": <file>
        }
    ]
}
```

**Response (Success):**
```json
{
    "success": true,
    "message": "Courier provider registration submitted successfully...",
    "data": {
        "id": 1,
        "name": "ABC Logistics Pvt. Ltd.",
        "company_email": "contact@abclogistics.com",
        "operational_status": "under_review",
        "created_at": "2025-12-14T10:30:00Z"
    }
}
```

---

### 2. Check Registration Status (Public)
```
GET /api/accounts/providers/check-status/?email=contact@abclogistics.com
GET /api/accounts/providers/check-status/?registration_number=REG123456
```

**Response:**
```json
{
    "success": true,
    "data": {
        "name": "ABC Logistics Pvt. Ltd.",
        "operational_status": "under_review",
        "created_at": "2025-12-14T10:30:00Z",
        "message": "Your registration is under review. You will receive an email once approved."
    }
}
```

---

### 3. List All Providers (Admin Only)
```
GET /api/accounts/providers/
GET /api/accounts/providers/?status=under_review

Authorization: Bearer <admin_token>
```

**Response:**
```json
{
    "count": 10,
    "results": [
        {
            "id": 1,
            "name": "ABC Logistics Pvt. Ltd.",
            "company_email": "contact@abclogistics.com",
            "operational_status": "under_review",
            "is_verified": false,
            "documents": [
                {
                    "id": 1,
                    "document_type": "company_registration",
                    "status": "pending",
                    "uploaded_at": "2025-12-14T10:30:00Z"
                }
            ],
            "created_at": "2025-12-14T10:30:00Z"
        }
    ]
}
```

---

### 4. Approve/Reject Provider (Admin Only)
```
POST /api/accounts/providers/<id>/approve/

Authorization: Bearer <admin_token>
Content-Type: application/json
```

**Request Body (Approve):**
```json
{
    "action": "approve"
}
```

**Request Body (Reject):**
```json
{
    "action": "reject",
    "rejection_reason": "Business license document is unclear. Please resubmit."
}
```

**Response (Approve):**
```json
{
    "success": true,
    "message": "Courier provider approved successfully. Credentials sent via email.",
    "data": {
        "provider_id": 1,
        "provider_name": "ABC Logistics Pvt. Ltd.",
        "admin_email": "contact@abclogistics.com",
        "operational_status": "active"
    }
}
```

---

### 5. Get Provider Details (Admin Only)
```
GET /api/accounts/providers/<id>/

Authorization: Bearer <admin_token>
```

**Response:**
```json
{
    "id": 1,
    "name": "ABC Logistics Pvt. Ltd.",
    "company_email": "contact@abclogistics.com",
    "company_phone": "+9779841234567",
    "registration_number": "REG123456",
    "operational_status": "active",
    "is_verified": true,
    "documents": [...],
    "total_riders": 5,
    "created_at": "2025-12-14T10:30:00Z"
}
```

---

## Workflow Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                    COURIER REGISTRATION WORKFLOW                     │
└─────────────────────────────────────────────────────────────────────┘

1. COURIER REGISTRATION
   ├── Courier fills registration form
   ├── Uploads required documents (Company Reg + PAN/VAT)
   ├── Submits registration
   └── Status: UNDER_REVIEW

2. ADMIN REVIEW
   ├── Admin logs in and views pending registrations
   ├── Reviews submitted documents
   └── Makes decision: APPROVE or REJECT

3a. IF APPROVED
   ├── All documents marked as APPROVED
   ├── Operational status: ACTIVE
   ├── System creates User account:
   │   ├── Email: company_email
   │   ├── Password: Random 12-char secure password
   │   ├── User Type: COURIER_COMPANY_ADMIN
   │   └── is_verified: True
   └── Email sent with credentials

3b. IF REJECTED
   ├── All documents marked as REJECTED
   ├── Operational status: SUSPENDED
   ├── Rejection reason stored
   └── Email sent with feedback

4. COURIER LOGIN
   ├── Receives email with credentials
   ├── Logs in using provided credentials
   ├── Changes password (recommended)
   └── Starts operations (add staff, riders, etc.)
```

---

## Database Models

### CourierProvider Model
```python
- name (CharField)
- company_email (EmailField, unique)
- company_phone (CharField)
- registration_number (CharField, unique)
- pan_vat_number (CharField)
- address_line (TextField)
- city (CharField)
- state (CharField)
- postal_code (CharField)
- country (CharField)
- operational_status (CharField)
  - PENDING_DOCUMENTS
  - UNDER_REVIEW
  - ACTIVE
  - SUSPENDED
- documents (GenericRelation to DocumentVerification)
```

### DocumentVerification Model
```python
- document_type (CharField)
  - COMPANY_PAN_VAT
  - COMPANY_REGISTRATION
  - COMPANY_BUSINESS_LICENSE
  - COMPANY_TAX_CLEARANCE
- document_number (CharField)
- uploaded_file (FileField)
- status (CharField)
  - PENDING
  - APPROVED
  - REJECTED
  - EXPIRED
- verified_by (ForeignKey to User)
- verified_at (DateTimeField)
- rejection_reason (TextField)
```

### User Model (Auto-created)
```python
- email (EmailField, unique)
- password (hashed)
- first_name (CharField)
- last_name (CharField)
- phone_number (CharField)
- user_type (CharField) → COURIER_COMPANY_ADMIN
- is_active (BooleanField) → True
- is_verified (BooleanField) → True
```

---

## Email Configuration

### Development (Console Backend)
Emails are printed to the console for testing.

```python
# settings.py
EMAIL_BACKEND = 'django.core.mail.backends.console.EmailBackend'
```

### Production (SMTP)
Configure in `.env` file:

```env
EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=your-app-password
DEFAULT_FROM_EMAIL=noreply@door2door.com
FRONTEND_URL=https://door2door.com
```

**Gmail Setup:**
1. Enable 2-Factor Authentication
2. Generate App Password
3. Use App Password in EMAIL_HOST_PASSWORD

---

## Testing the Flow

### 1. Test Registration (using curl or Postman)

```bash
curl -X POST http://localhost:8000/api/accounts/providers/register/ \
  -F "name=Test Logistics Ltd" \
  -F "company_email=test@logistics.com" \
  -F "company_phone=+9779841234567" \
  -F "registration_number=TEST123" \
  -F "pan_vat_number=PAN123" \
  -F "address_line=Kathmandu" \
  -F "city=Kathmandu" \
  -F "state=Bagmati" \
  -F "postal_code=44600" \
  -F "country=Nepal" \
  -F "documents[0][document_type]=company_registration" \
  -F "documents[0][document_number]=TEST123" \
  -F "documents[0][uploaded_file]=@/path/to/file.pdf" \
  -F "documents[1][document_type]=company_pan_vat" \
  -F "documents[1][document_number]=PAN123" \
  -F "documents[1][uploaded_file]=@/path/to/file2.pdf"
```

### 2. Check Registration Status

```bash
curl http://localhost:8000/api/accounts/providers/check-status/?email=test@logistics.com
```

### 3. Admin Approval (requires admin token)

```bash
curl -X POST http://localhost:8000/api/accounts/providers/1/approve/ \
  -H "Authorization: Bearer <admin_token>" \
  -H "Content-Type: application/json" \
  -d '{"action": "approve"}'
```

### 4. Check Console for Email
In development, the email with credentials will be printed to the console.

---

## Security Features

1. **Password Generation**: 12-character random secure password
2. **Document Validation**: File size (5MB) and type (PDF/JPEG/PNG) restrictions
3. **Email Verification**: Credentials sent only to registered company email
4. **Status Tracking**: Complete audit trail of approval process
5. **Admin-Only Actions**: Only system admins can approve/reject
6. **Unique Constraints**: Email and registration number must be unique

---

## Next Steps

1. **Frontend Integration**:
   - Create registration form with file upload
   - Admin dashboard for review
   - Status tracking page

2. **Enhanced Features**:
   - Email verification before registration
   - Document expiry reminders
   - Re-submission workflow for rejected applications
   - Multi-stage approval process

3. **Notifications**:
   - SMS notifications
   - In-app notifications
   - Webhook integrations

4. **Analytics**:
   - Track approval rates
   - Average review time
   - Document rejection reasons

---

## Error Handling

### Common Errors

1. **Duplicate Registration**:
```json
{
    "success": false,
    "errors": {
        "company_email": ["A courier provider with this email already exists."]
    }
}
```

2. **Missing Required Documents**:
```json
{
    "success": false,
    "errors": {
        "documents": ["Required document 'company_registration' is missing."]
    }
}
```

3. **Invalid File Type**:
```json
{
    "success": false,
    "errors": {
        "documents": {
            "0": {
                "uploaded_file": ["Only PDF, JPEG, and PNG files are allowed."]
            }
        }
    }
}
```

---

## Support

For issues or questions:
- Email: support@door2door.com
- Documentation: https://docs.door2door.com
- GitHub: https://github.com/door2door/backend
