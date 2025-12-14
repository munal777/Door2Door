# Visual Workflow Diagrams

## 1. Complete Registration & Approval Flow

```
┌────────────────────────────────────────────────────────────────────────┐
│                          COURIER COMPANY                                │
└────────────────────────────────────────────────────────────────────────┘
                                    │
                                    │ 1. Register
                                    ↓
        ┌───────────────────────────────────────────────────┐
        │  POST /api/accounts/providers/register/           │
        │                                                    │
        │  - Company Details (name, email, phone, etc.)     │
        │  - Documents[] (files + metadata)                 │
        │    • Company Registration (required)              │
        │    • PAN/VAT Certificate (required)               │
        │    • Business License (optional)                  │
        └───────────────────────────────────────────────────┘
                                    │
                    ┌───────────────┴───────────────┐
                    │  Validation & Processing      │
                    │  - Check unique email/reg#    │
                    │  - Validate file types        │
                    │  - Verify required docs       │
                    └───────────────┬───────────────┘
                                    │
                                    ↓
        ┌───────────────────────────────────────────────────┐
        │         CourierProvider Created                    │
        │         operational_status: UNDER_REVIEW           │
        │                                                    │
        │         DocumentVerification Records Created       │
        │         status: PENDING                            │
        └───────────────────────────────────────────────────┘
                                    │
                                    │ 2. Notification (optional)
                                    ↓
        ┌───────────────────────────────────────────────────┐
        │     "Registration Submitted Successfully"          │
        │     "You will receive email once approved"         │
        └───────────────────────────────────────────────────┘


═══════════════════════════════════════════════════════════════════════════


┌────────────────────────────────────────────────────────────────────────┐
│                          SYSTEM ADMIN                                   │
└────────────────────────────────────────────────────────────────────────┘
                                    │
                                    │ 3. Login & View Pending
                                    ↓
        ┌───────────────────────────────────────────────────┐
        │  GET /api/accounts/providers/                      │
        │  GET /api/accounts/providers/?status=under_review  │
        │                                                    │
        │  Authorization: Bearer <admin_token>               │
        └───────────────────────────────────────────────────┘
                                    │
                                    ↓
        ┌───────────────────────────────────────────────────┐
        │         List of Pending Couriers                   │
        │         - View company details                     │
        │         - View submitted documents                 │
        │         - Check document statuses                  │
        └───────────────────────────────────────────────────┘
                                    │
                                    │ 4. Review Documents
                                    │
                    ┌───────────────┴───────────────┐
                    │  Admin Reviews:               │
                    │  - Registration certificate   │
                    │  - PAN/VAT documents         │
                    │  - Business licenses          │
                    │  - Company legitimacy         │
                    └───────────────┬───────────────┘
                                    │
                            ┌───────┴────────┐
                            │   Decision?    │
                            └───────┬────────┘
                    ┌───────────────┴───────────────┐
                    │                               │
                ┌───▼───┐                      ┌───▼───┐
                │APPROVE│                      │REJECT │
                └───┬───┘                      └───┬───┘
                    │                               │
                    │                               │
┌───────────────────▼────────────────┐  ┌──────────▼──────────────────┐
│  APPROVAL FLOW                      │  │  REJECTION FLOW              │
├─────────────────────────────────────┤  ├──────────────────────────────┤
│ POST /providers/1/approve/          │  │ POST /providers/1/approve/   │
│ {"action": "approve"}               │  │ {"action": "reject",         │
│                                     │  │  "rejection_reason": "..."}  │
│                                     │  │                              │
│ 5a. System Actions:                 │  │ 5b. System Actions:          │
│   ├─ Update Documents               │  │   ├─ Update Documents        │
│   │  (pending → approved)           │  │   │  (pending → rejected)    │
│   │                                 │  │   │                          │
│   ├─ Update Provider Status         │  │   ├─ Update Provider Status  │
│   │  (under_review → active)        │  │   │  (under_review →         │
│   │                                 │  │   │   suspended)             │
│   │                                 │  │   │                          │
│   ├─ CREATE USER ACCOUNT ⭐         │  │   └─ Send Rejection Email    │
│   │  ┌─────────────────────┐       │  │      with feedback           │
│   │  │ User.objects.create │       │  │                              │
│   │  │ email: company_email│       │  └──────────────────────────────┘
│   │  │ password: Random(12)│       │                   │
│   │  │ type: COURIER_ADMIN │       │                   │
│   │  │ is_verified: True   │       │                   ↓
│   │  │ is_active: True     │       │  ┌────────────────────────────┐
│   │  └─────────────────────┘       │  │ Email to Courier:          │
│   │                                 │  │ "Registration needs        │
│   └─ Send Approval Email            │  │  corrections..."           │
│      with credentials               │  │                            │
│                                     │  │ Rejection Reason:          │
└─────────────────┬───────────────────┘  │ "License unclear, please   │
                  │                       │  resubmit..."              │
                  ↓                       └────────────────────────────┘
┌─────────────────────────────────────┐
│ Email to Courier:                    │
│                                      │
│ Subject: Welcome to Door2Door!       │
│                                      │
│ Your account is approved!            │
│                                      │
│ Login Credentials:                   │
│ Email: contact@company.com           │
│ Password: xK9mP2nQ7sLt               │
│                                      │
│ Login URL: http://app.com/login      │
│                                      │
│ Please change password after login   │
└──────────────────┬──────────────────┘
                   │
                   │ 6. Courier receives email
                   ↓


═══════════════════════════════════════════════════════════════════════════


┌────────────────────────────────────────────────────────────────────────┐
│                    COURIER COMPANY (POST-APPROVAL)                      │
└────────────────────────────────────────────────────────────────────────┘
                                    │
                                    │ 7. Login
                                    ↓
        ┌───────────────────────────────────────────────────┐
        │  POST /api/accounts/token/                         │
        │                                                    │
        │  {                                                 │
        │    "email": "contact@company.com",                │
        │    "password": "xK9mP2nQ7sLt"                     │
        │  }                                                 │
        └───────────────────────────────────────────────────┘
                                    │
                                    ↓
        ┌───────────────────────────────────────────────────┐
        │  Receives JWT Token                                │
        │  {                                                 │
        │    "access": "eyJ0eXAiOiJKV1QiLCJh...",          │
        │    "refresh": "eyJ0eXAiOiJKV1QiLCJ..."           │
        │  }                                                 │
        └───────────────────────────────────────────────────┘
                                    │
                                    │ 8. Access Dashboard
                                    ↓
        ┌───────────────────────────────────────────────────┐
        │         COURIER DASHBOARD                          │
        │                                                    │
        │  Now can:                                          │
        │  ✓ Add staff members                               │
        │  ✓ Register riders                                 │
        │  ✓ Manage orders                                   │
        │  ✓ View analytics                                  │
        │  ✓ Update company profile                          │
        └───────────────────────────────────────────────────┘
```

---

## 2. Data Model Relationships

```
┌─────────────────────────────────────────────────────────────────┐
│                         User (accounts_user)                     │
├─────────────────────────────────────────────────────────────────┤
│ • id (PK)                                                        │
│ • email (unique)                                                 │
│ • password (hashed)                                              │
│ • user_type (consumer/courier_admin/rider/admin)                │
│ • is_active, is_verified                                         │
└────────┬────────────────────────────────────────────┬───────────┘
         │                                            │
         │ verified_by (FK)                           │ created automatically
         │                                            │ on approval
         │                                            │
         ↓                                            ↓
┌────────────────────────────┐        ┌─────────────────────────────────┐
│ DocumentVerification        │        │ CourierProvider                 │
│ (accounts_documentverif.)   │        │ (accounts_courierprovider)      │
├────────────────────────────┤        ├─────────────────────────────────┤
│ • id (PK)                  │        │ • id (PK)                       │
│ • document_type            │        │ • name                          │
│ • document_number          │        │ • company_email (unique)        │
│ • uploaded_file            │◄───┐   │ • registration_number (unique)  │
│ • status (pending/approved)│    │   │ • operational_status            │
│ • verified_by (FK to User) │    │   │   - pending_documents           │
│ • verified_at              │    │   │   - under_review                │
│ • rejection_reason         │    │   │   - active                      │
│ • content_type (FK)        │    │   │   - suspended                   │
│ • object_id                │    │   │ • is_active                     │
└────────────────────────────┘    │   │ • documents (GenericRelation)   │
         ▲                        │   └─────────────────────────────────┘
         │                        │
         │ GenericForeignKey      │
         └────────────────────────┘


Relationship: 
- CourierProvider (1) ←→ (Many) DocumentVerification
- DocumentVerification (Many) ←→ (1) User (verified_by)
- CourierProvider (1) ←→ (1) User (admin account - via email)
```

---

## 3. Status State Machine

```
CourierProvider.operational_status:

    ┌─────────────────────┐
    │ PENDING_DOCUMENTS   │ (Initial, if no docs)
    └──────────┬──────────┘
               │
               │ Documents submitted
               ↓
    ┌─────────────────────┐
    │   UNDER_REVIEW      │ ◄─── Registration with docs
    └──────────┬──────────┘
               │
        ┌──────┴──────┐
        │             │
        ↓             ↓
┌──────────┐    ┌─────────────┐
│  ACTIVE  │    │  SUSPENDED  │
│          │    │ (Rejected)  │
└──────────┘    └─────────────┘


DocumentVerification.status:

    ┌─────────────────┐
    │    PENDING      │ (Initial)
    └────────┬────────┘
             │
      ┌──────┴──────┐
      │             │
      ↓             ↓
┌──────────┐  ┌──────────┐
│ APPROVED │  │ REJECTED │
└──────────┘  └──────────┘
      │
      │ (time passes)
      ↓
┌──────────┐
│ EXPIRED  │ (future feature)
└──────────┘
```

---

## 4. API Endpoint Architecture

```
/api/accounts/
    │
    ├── token/                          [POST] Get JWT token
    │
    └── providers/
        │
        ├── register/                   [POST] Register new courier
        │                               • Public access
        │                               • Multipart form data
        │                               • Returns: provider ID + status
        │
        ├── check-status/               [GET]  Check registration status
        │                               • Public access
        │                               • Query: ?email= or ?registration_number=
        │                               • Returns: status + message
        │
        ├── (list)                      [GET]  List all providers
        │                               • Admin only
        │                               • Query: ?status=under_review
        │                               • Returns: paginated list
        │
        ├── <id>/                       [GET]  Get provider details
        │                               • Admin only
        │                               • Returns: full details + documents
        │
        └── <id>/approve/               [POST] Approve/Reject provider
                                        • Admin only
                                        • Body: {"action": "approve/reject"}
                                        • Triggers: user creation + email
```

---

## 5. Security & Permission Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                     REQUEST COMES IN                             │
└───────────────────────────────┬─────────────────────────────────┘
                                │
                    ┌───────────┴───────────┐
                    │   Which Endpoint?     │
                    └───────────┬───────────┘
                                │
        ┌───────────────────────┼───────────────────────┐
        │                       │                       │
        ↓                       ↓                       ↓
┌───────────────┐     ┌────────────────┐     ┌────────────────┐
│ register/     │     │ check-status/  │     │ Other          │
│ (Public)      │     │ (Public)       │     │ endpoints      │
└───────┬───────┘     └────────┬───────┘     └────────┬───────┘
        │                      │                      │
        │                      │                      │
        ↓                      ↓                      ↓
┌───────────────┐     ┌────────────────┐     ┌────────────────┐
│ No Auth       │     │ No Auth        │     │ Check Auth     │
│ Required      │     │ Required       │     │ Header         │
└───────┬───────┘     └────────┬───────┘     └────────┬───────┘
        │                      │                      │
        │                      │              ┌───────┴───────┐
        │                      │              │ JWT Token     │
        │                      │              │ Valid?        │
        │                      │              └───────┬───────┘
        │                      │                      │
        │                      │              ┌───────┴───────┐
        │                      │              │ User Type?    │
        │                      │              └───────┬───────┘
        │                      │                      │
        │                      │              ┌───────┴───────┐
        │                      │              │ Is Admin?     │
        │                      │              └───────┬───────┘
        │                      │                      │
        ↓                      ↓                      ↓
┌───────────────┐     ┌────────────────┐     ┌────────────────┐
│ Process       │     │ Process        │     │ Grant Access   │
│ Request       │     │ Request        │     │ or 403         │
└───────────────┘     └────────────────┘     └────────────────┘
```

---

## 6. Email Flow (Development vs Production)

```
Approval Triggered
        │
        ↓
┌───────────────────────────────────┐
│ CourierProviderApprovalSerializer │
│ .approve_provider()               │
└───────────────┬───────────────────┘
                │
                ↓
┌───────────────────────────────────┐
│ _send_approval_email()            │
│ - Formats email content           │
│ - Includes credentials            │
│ - Adds login URL                  │
└───────────────┬───────────────────┘
                │
                ↓
┌───────────────────────────────────┐
│ Django send_mail()                │
└───────────────┬───────────────────┘
                │
        ┌───────┴────────┐
        │                │
        ↓                ↓
┌──────────────┐  ┌──────────────────┐
│ DEVELOPMENT  │  │   PRODUCTION     │
│              │  │                  │
│ Console      │  │   SMTP Server    │
│ Backend      │  │   (Gmail, etc.)  │
│              │  │                  │
│ Prints to    │  │   Sends actual   │
│ terminal     │  │   email          │
│              │  │                  │
│ Good for     │  │   Real users     │
│ testing      │  │   receive email  │
└──────────────┘  └──────────────────┘
```

---

## 7. File Upload & Storage Flow

```
Client uploads file
        │
        ↓
┌───────────────────────────────────┐
│ Multipart Form Data               │
│ documents[0][uploaded_file]: file │
└───────────────┬───────────────────┘
                │
                ↓
┌───────────────────────────────────┐
│ DocumentUploadSerializer          │
│ - Validates file size (< 5MB)     │
│ - Validates type (PDF/JPG/PNG)    │
└───────────────┬───────────────────┘
                │
                ↓
┌───────────────────────────────────┐
│ Django FileField                  │
│ upload_to='documents/%Y/%m/%d/'   │
└───────────────┬───────────────────┘
                │
                ↓
┌───────────────────────────────────┐
│ File System Storage               │
│                                   │
│ media/                            │
│  └── documents/                   │
│       └── 2025/                   │
│            └── 12/                │
│                 └── 14/           │
│                     ├── reg_xxx.pdf│
│                     └── pan_xxx.pdf│
└───────────────────────────────────┘

Future: Can be replaced with:
- AWS S3
- Azure Blob Storage
- Google Cloud Storage
- etc.
```

This visual guide should help understand the complete workflow! 🎨
