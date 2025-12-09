# Document Verification Architecture

## Overview
The `DocumentVerification` model is the **single source of truth** for all document uploads and verification workflows in the Door2Door platform. It eliminates redundancy by centralizing all document-related data and verification status tracking.

---

## Why DocumentVerification Model?

### ❌ Old Approach (Redundant)
Previously, each model (CourierProvider, Rider) had its own verification fields:
- `status` (pending/approved/rejected)
- `verified_by` (admin who verified)
- `verified_at` (timestamp)
- `rejection_reason`

**Problems:**
- Code duplication across multiple models
- Hard to track document history
- Difficult to implement document resubmission
- No centralized document management

### ✅ New Approach (Centralized)
Now we have **ONE model** to handle ALL documents:
```
DocumentVerification (One model for everything)
    ├── For CourierProvider documents
    ├── For Rider documents
    └── Future: Any other document types
```

---

## How It Works

### 1. Document Submission
When a courier company or rider registers, they submit documents:

```python
# Example: Company uploads registration certificate
doc = DocumentVerification.objects.create(
    entity_type='company',
    entity_id=courier_provider.id,
    document_type=DocumentVerification.DocumentType.COMPANY_REGISTRATION,
    uploaded_file=file,
    uploaded_by=user
)
```

### 2. Document Verification (by System Admin)
System Admin reviews and approves/rejects:

```python
# Admin approves document
doc.status = DocumentVerification.VerificationStatus.APPROVED
doc.verified_by = admin_user
doc.verified_at = timezone.now()
doc.save()
```

### 3. Checking Verification Status
Models query their related documents to determine operational status:

```python
# Check if company is verified
@property
def is_verified(self):
    required_docs = [
        DocumentVerification.DocumentType.COMPANY_REGISTRATION,
        DocumentVerification.DocumentType.PAN_VAT_CERTIFICATE,
    ]
    
    for doc_type in required_docs:
        if not self.documents.filter(
            document_type=doc_type,
            status=DocumentVerification.VerificationStatus.APPROVED
        ).exists():
            return False
    
    return True
```

---

## Model Relationships

### CourierProvider ⟷ DocumentVerification
```python
class CourierProvider(models.Model):
    # No verification fields here anymore!
    operational_status = models.CharField(...)  # Only operational status
    
    @property
    def is_verified(self):
        # Checks DocumentVerification for approved documents
        return self.documents.filter(
            document_type__in=[...required_docs...],
            status='approved'
        ).count() == len(required_docs)
```

Related name: `company.documents.all()` returns all documents for that company.

### Rider ⟷ DocumentVerification
```python
class Rider(models.Model):
    # No verification fields here anymore!
    operational_status = models.CharField(...)
    
    @property
    def is_verified(self):
        # Checks DocumentVerification for approved documents
        return self.documents.filter(
            document_type__in=[...required_docs...],
            status='approved'
        ).count() == len(required_docs)
```

Related name: `rider.documents.all()` returns all documents for that rider.

---

## Document Types & Requirements

### For Courier Companies (Required)
1. **COMPANY_REGISTRATION** - Business registration certificate
2. **PAN_VAT_CERTIFICATE** - Tax registration

### For Riders (Required)
1. **DRIVING_LICENSE** - Valid driving license
2. **CITIZENSHIP** - National ID/Citizenship card

### Optional Documents
- **VEHICLE_REGISTRATION** - Vehicle ownership/registration
- **INSURANCE_CERTIFICATE** - Insurance documents
- **OTHER** - Any other supporting documents

---

## Status Flow

```
┌─────────────────┐
│  PENDING        │  ← Initial state when document uploaded
└────────┬────────┘
         │
         ├──→ UNDER_REVIEW  ← System Admin starts review
         │
         ├──→ APPROVED      ← Document verified & accepted
         │
         └──→ REJECTED      ← Document rejected (can resubmit)
```

---

## Operational Status (CourierProvider & Rider)

The `operational_status` field tracks the overall business status:

```
PENDING_DOCUMENTS  ← Waiting for document submission
         ↓
UNDER_REVIEW       ← Documents submitted, under verification
         ↓
ACTIVE             ← All documents approved, can operate
         ↓
SUSPENDED          ← Temporarily suspended by admin
```

**Important:** `operational_status` is manually managed based on business rules, while `is_verified` is automatically computed from document approval status.

---

## Key Benefits

### 1. **No Redundancy**
- All verification logic in ONE place
- No duplicate fields across models

### 2. **Easy Document Tracking**
- View all documents for any entity
- Track submission history
- Support document resubmission

### 3. **Flexible & Scalable**
- Easy to add new document types
- Works for any future entity types
- Centralized admin interface

### 4. **Clean Separation of Concerns**
- `DocumentVerification` = Document storage & verification
- `CourierProvider/Rider` = Business entity & operational status

---

## Usage Examples

### Check if company can operate
```python
if company.can_operate:
    # Company is active AND all documents approved
    allow_operations()
```

### Get all pending documents for review
```python
pending_docs = DocumentVerification.objects.filter(
    status=DocumentVerification.VerificationStatus.PENDING
)
```

### Get all documents for a specific company
```python
company_docs = company.documents.all()
for doc in company_docs:
    print(f"{doc.document_type}: {doc.status}")
```

### Check rider verification status
```python
if rider.is_verified:
    # All required documents approved
    allow_deliveries()
```

---

## Summary

**DocumentVerification** is a centralized, reusable model that:
- Stores all document uploads
- Tracks verification status
- Links documents to any entity (company, rider, etc.)
- Provides clean separation between document verification and business operations

This architecture makes the system **maintainable, scalable, and DRY (Don't Repeat Yourself)**.
