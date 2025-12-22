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