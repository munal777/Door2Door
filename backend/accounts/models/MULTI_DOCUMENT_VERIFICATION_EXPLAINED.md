# How Multiple Documents Work with DocumentVerification

## Your Question ✅
**"Courier provider and rider need to provide multiple documents for verification. How does a single `document_type` choice field handle multiple documents?"**

## The Answer 🎯

**One DocumentVerification record = One document file**

When a company or rider needs to submit multiple documents, they create **multiple DocumentVerification records** - one for each document.

---

## Real-World Example

### Scenario: Courier Company Registration

A courier company needs to submit **2 required documents**:
1. Company Registration Certificate
2. PAN/VAT Certificate

### Database Records Created:

```python
# Record 1: Company Registration
DocumentVerification.objects.create(
    entity_type='courier_provider',
    entity_id=123,  # Company ID
    document_type='company_registration',  # ← Choice 1
    uploaded_file='registration_cert.pdf',
    status='pending'
)

# Record 2: PAN/VAT Certificate  
DocumentVerification.objects.create(
    entity_type='courier_provider',
    entity_id=123,  # Same company ID
    document_type='company_pan_vat',  # ← Choice 2 (different document)
    uploaded_file='pan_vat_cert.pdf',
    status='pending'
)
```

### Result in Database:

| ID | entity_type | entity_id | document_type | uploaded_file | status |
|----|-------------|-----------|---------------|---------------|---------|
| 1  | courier_provider | 123 | company_registration | registration_cert.pdf | pending |
| 2  | courier_provider | 123 | company_pan_vat | pan_vat_cert.pdf | pending |

**Two separate rows = Two separate documents!**

---

## Scenario: Rider Registration

A rider needs to submit **2 required documents**:
1. Driving License
2. ID Proof (Citizenship)

### Database Records Created:

```python
# Record 1: Driving License
DocumentVerification.objects.create(
    entity_type='rider',
    entity_id=456,  # Rider ID
    document_type='rider_driving_license',  # ← Choice 1
    uploaded_file='license.pdf',
    status='pending'
)

# Record 2: ID Proof
DocumentVerification.objects.create(
    entity_type='rider',
    entity_id=456,  # Same rider ID
    document_type='rider_id_proof',  # ← Choice 2 (different document)
    uploaded_file='citizenship.pdf',
    status='pending'
)
```

### Result in Database:

| ID | entity_type | entity_id | document_type | uploaded_file | status |
|----|-------------|-----------|---------------|---------------|---------|
| 3  | rider | 456 | rider_driving_license | license.pdf | pending |
| 4  | rider | 456 | rider_id_proof | citizenship.pdf | pending |

**Again, two separate rows!**

---

## How Verification Works

### Step 1: Upload Documents
Company/Rider uploads each document → Creates separate `DocumentVerification` records

### Step 2: System Admin Reviews Each Document
```python
# Admin reviews document 1
doc1 = DocumentVerification.objects.get(id=1)
doc1.approve(admin_user)  # Status: pending → approved

# Admin reviews document 2  
doc2 = DocumentVerification.objects.get(id=2)
doc2.approve(admin_user)  # Status: pending → approved
```

### Step 3: Check if All Required Documents Approved

```python
# In CourierProvider model
@property
def is_verified(self):
    required_docs = [
        DocumentVerification.DocumentType.COMPANY_REGISTRATION,
        DocumentVerification.DocumentType.COMPANY_PAN_VAT,
    ]
    
    # Check if BOTH documents exist AND are approved
    for doc_type in required_docs:
        if not self.documents.filter(
            document_type=doc_type,
            status=DocumentVerification.VerificationStatus.APPROVED
        ).exists():
            return False  # Missing or not approved!
    
    return True  # All required documents approved ✅
```

---

## Document Type Mapping

### For Courier Companies (Required)
| Document Type Enum | Description | File Example |
|-------------------|-------------|--------------|
| `COMPANY_REGISTRATION` | Business registration | `reg_cert.pdf` |
| `COMPANY_PAN_VAT` | Tax certificate | `pan_vat.pdf` |

### For Riders (Required)
| Document Type Enum | Description | File Example |
|--------------------|-------------|--------------|
| `RIDER_DRIVING_LICENSE` | Valid driving license | `license.pdf` |
| `RIDER_ID_PROOF` | Citizenship/ID card | `citizenship.pdf` |

### Optional Documents (Both)
| Document Type Enum | Description |
|--------------------|-------------|
| `COMPANY_BUSINESS_LICENSE` | Business operation license |
| `COMPANY_TAX_CLEARANCE` | Tax clearance |
| `RIDER_VEHICLE_REGISTRATION` | Vehicle ownership |
| `RIDER_VEHICLE_INSURANCE` | Insurance papers |
| `RIDER_PHOTO` | Profile photo |
| `OTHER` | Any other documents |

---

## Querying Documents

### Get all documents for a company
```python
company = CourierProvider.objects.get(id=123)
all_docs = company.documents.all()

# Result: QuerySet with multiple DocumentVerification records
for doc in all_docs:
    print(f"{doc.document_type}: {doc.status}")

# Output:
# company_registration: approved
# company_pan_vat: approved
```

### Get all documents for a rider
```python
rider = Rider.objects.get(id=456)
all_docs = rider.documents.all()

for doc in all_docs:
    print(f"{doc.document_type}: {doc.status}")

# Output:
# rider_driving_license: approved
# rider_id_proof: pending
```

### Get specific document type
```python
# Get only driving license
license_doc = rider.documents.filter(
    document_type=DocumentVerification.DocumentType.RIDER_DRIVING_LICENSE
).first()
```

---

## Key Points Summary

1. **One record per document** - Not one record for all documents
2. **`document_type` is a choice field** - Specifies which type of document this record represents
3. **Multiple records same entity** - Same company/rider can have multiple DocumentVerification records
4. **Each verified independently** - System admin approves/rejects each document separately
5. **Verification check** - Models check if ALL required document types are approved

---

## Visual Flow

```
Courier Company Registration
    │
    ├─ Uploads Registration Cert → DocumentVerification Record 1 (company_registration)
    ├─ Uploads PAN/VAT Cert → DocumentVerification Record 2 (company_pan_vat)
    │
    ↓ System Admin Reviews
    │
    ├─ Record 1: APPROVED ✅
    ├─ Record 2: APPROVED ✅
    │
    ↓ Check is_verified
    │
    └─ Both approved → is_verified = True → operational_status = ACTIVE
```

---

## Why This Design?

✅ **Flexibility** - Easy to add/remove document types  
✅ **Independent verification** - Each document verified separately  
✅ **Resubmission support** - Can reupload rejected documents  
✅ **Audit trail** - Track history of each document  
✅ **Scalability** - Same model works for any entity type  
✅ **No redundancy** - All verification logic in one place  

This is a standard database design pattern called **"One-to-Many Relationship"** where:
- One CourierProvider → Many DocumentVerification records
- One Rider → Many DocumentVerification records
