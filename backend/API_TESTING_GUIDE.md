# API Testing Guide for Courier Provider Registration

## Quick Start Testing

### Prerequisites
1. Django server running: `python manage.py runserver`
2. Migrations applied: `python manage.py migrate`
3. Media folder exists for file uploads

---

## Test 1: Register a Courier Provider

### Using curl (Bash/Linux/macOS)

```bash
curl -X POST http://localhost:8000/api/accounts/providers/register/ \
  -F "name=ABC Logistics Pvt. Ltd." \
  -F "company_email=contact@abclogistics.com" \
  -F "company_phone=+9779841234567" \
  -F "registration_number=REG123456" \
  -F "pan_vat_number=PAN123456" \
  -F "address_line=Thamel, Kathmandu" \
  -F "city=Kathmandu" \
  -F "state=Bagmati" \
  -F "postal_code=44600" \
  -F "country=Nepal" \
  -F "documents[0][document_type]=company_registration" \
  -F "documents[0][document_number]=REG123456" \
  -F "documents[0][uploaded_file]=@/path/to/registration.pdf" \
  -F "documents[1][document_type]=company_pan_vat" \
  -F "documents[1][document_number]=PAN123456" \
  -F "documents[1][uploaded_file]=@/path/to/pan.pdf"
```

### Using PowerShell (Windows)

```powershell
# Create a test PDF file first
"Test PDF Content" | Out-File -FilePath test_registration.pdf -Encoding utf8

# Make the API request
$uri = "http://localhost:8000/api/accounts/providers/register/"
$form = @{
    name = "ABC Logistics Pvt. Ltd."
    company_email = "contact@abclogistics.com"
    company_phone = "+9779841234567"
    registration_number = "REG123456"
    pan_vat_number = "PAN123456"
    address_line = "Thamel, Kathmandu"
    city = "Kathmandu"
    state = "Bagmati"
    postal_code = "44600"
    country = "Nepal"
    "documents[0][document_type]" = "company_registration"
    "documents[0][document_number]" = "REG123456"
    "documents[0][uploaded_file]" = Get-Item -Path "test_registration.pdf"
    "documents[1][document_type]" = "company_pan_vat"
    "documents[1][document_number]" = "PAN123456"
    "documents[1][uploaded_file]" = Get-Item -Path "test_registration.pdf"
}

Invoke-RestMethod -Uri $uri -Method Post -Form $form
```

### Using Postman

1. **Create New Request**: POST request to `http://localhost:8000/api/accounts/providers/register/`

2. **Set Body**: Select "form-data" type

3. **Add Fields**:
   ```
   name: ABC Logistics Pvt. Ltd.
   company_email: contact@abclogistics.com
   company_phone: +9779841234567
   registration_number: REG123456
   pan_vat_number: PAN123456
   address_line: Thamel, Kathmandu
   city: Kathmandu
   state: Bagmati
   postal_code: 44600
   country: Nepal
   ```

4. **Add Nested Documents** (as JSON string):
   ```
   Key: documents
   Value: [
     {
       "document_type": "company_registration",
       "document_number": "REG123456",
       "uploaded_file": <FILE>
     },
     {
       "document_type": "company_pan_vat",
       "document_number": "PAN123456",
       "uploaded_file": <FILE>
     }
   ]
   ```

   **Alternative Flat Structure**:
   ```
   documents[0][document_type]: company_registration
   documents[0][document_number]: REG123456
   documents[0][uploaded_file]: <FILE> (select file)
   documents[1][document_type]: company_pan_vat
   documents[1][document_number]: PAN123456
   documents[1][uploaded_file]: <FILE> (select file)
   ```

---

## Test 2: Check Registration Status

### Using curl

```bash
# Check by email
curl "http://localhost:8000/api/accounts/providers/check-status/?email=contact@abclogistics.com"

# Check by registration number
curl "http://localhost:8000/api/accounts/providers/check-status/?registration_number=REG123456"
```

### Using Postman

```
GET http://localhost:8000/api/accounts/providers/check-status/?email=contact@abclogistics.com
```

### Expected Response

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

## Test 3: Create System Admin (Django Shell)

```bash
python manage.py shell
```

```python
from django.contrib.auth import get_user_model
User = get_user_model()

# Create admin user
admin = User.objects.create_user(
    email='admin@door2door.com',
    password='admin123',
    first_name='System',
    last_name='Admin',
    user_type='admin',
    is_staff=True,
    is_active=True,
    is_verified=True
)
print(f"Admin created: {admin.email}")
```

---

## Test 4: Get Admin JWT Token

### Create Token Endpoint (if not exists)

Add to `accounts/urls.py`:

```python
from rest_framework_simplejwt.views import TokenObtainPairView

urlpatterns = [
    path('token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    # ... other urls
]
```

### Get Token

```bash
curl -X POST http://localhost:8000/api/accounts/token/ \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@door2door.com", "password": "admin123"}'
```

### Response

```json
{
  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "access": "eyJ0eXAiOiJKV1QiLCJhbGc..."
}
```

Copy the `access` token for next requests.

---

## Test 5: List All Providers (Admin Only)

```bash
curl -X GET http://localhost:8000/api/accounts/providers/ \
  -H "Authorization: Bearer <your_access_token>"
```

### With Status Filter

```bash
curl -X GET "http://localhost:8000/api/accounts/providers/?status=under_review" \
  -H "Authorization: Bearer <your_access_token>"
```

---

## Test 6: Approve Courier Provider (Admin Only)

```bash
curl -X POST http://localhost:8000/api/accounts/providers/1/approve/ \
  -H "Authorization: Bearer <your_access_token>" \
  -H "Content-Type: application/json" \
  -d '{"action": "approve"}'
```

### Expected Response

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

### Check Console for Email

In development mode (console backend), check your Django runserver terminal for the email output:

```
Content-Type: text/plain; charset="utf-8"
MIME-Version: 1.0
Content-Transfer-Encoding: 7bit
Subject: Welcome to Door2Door - Your Account is Approved!
From: noreply@door2door.com
To: contact@abclogistics.com

Dear ABC Logistics Pvt. Ltd.,

Congratulations! Your courier provider registration has been approved...

Email: contact@abclogistics.com
Temporary Password: AbC123XyZ456
...
```

---

## Test 7: Reject Courier Provider (Admin Only)

```bash
curl -X POST http://localhost:8000/api/accounts/providers/1/approve/ \
  -H "Authorization: Bearer <your_access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "reject",
    "rejection_reason": "Business license document is not clear. Please resubmit a high-quality scan."
  }'
```

---

## Test 8: Login as Courier Admin

After approval, use the credentials from the email:

```bash
curl -X POST http://localhost:8000/api/accounts/token/ \
  -H "Content-Type: application/json" \
  -d '{
    "email": "contact@abclogistics.com",
    "password": "AbC123XyZ456"
  }'
```

---

## Test 9: Get Provider Details

```bash
curl -X GET http://localhost:8000/api/accounts/providers/1/ \
  -H "Authorization: Bearer <admin_access_token>"
```

---

## Complete Test Flow (Python Script)

```python
import requests
import json

BASE_URL = "http://localhost:8000/api/accounts"

# Step 1: Register courier provider
print("1. Registering courier provider...")
files = {
    'documents[0][uploaded_file]': ('registration.pdf', open('test.pdf', 'rb'), 'application/pdf'),
    'documents[1][uploaded_file]': ('pan.pdf', open('test.pdf', 'rb'), 'application/pdf'),
}
data = {
    'name': 'Test Logistics Ltd',
    'company_email': 'test@logistics.com',
    'company_phone': '+9779841234567',
    'registration_number': 'TEST123',
    'pan_vat_number': 'PAN123',
    'address_line': 'Kathmandu',
    'city': 'Kathmandu',
    'state': 'Bagmati',
    'postal_code': '44600',
    'country': 'Nepal',
    'documents[0][document_type]': 'company_registration',
    'documents[0][document_number]': 'TEST123',
    'documents[1][document_type]': 'company_pan_vat',
    'documents[1][document_number]': 'PAN123',
}

response = requests.post(f"{BASE_URL}/providers/register/", data=data, files=files)
print(f"Status: {response.status_code}")
print(f"Response: {response.json()}\n")

# Step 2: Check status
print("2. Checking registration status...")
response = requests.get(f"{BASE_URL}/providers/check-status/", params={'email': 'test@logistics.com'})
print(f"Response: {response.json()}\n")

# Step 3: Get admin token
print("3. Getting admin token...")
response = requests.post(f"{BASE_URL}/token/", json={
    'email': 'admin@door2door.com',
    'password': 'admin123'
})
admin_token = response.json()['access']
print(f"Admin token: {admin_token[:50]}...\n")

# Step 4: List providers (admin)
print("4. Listing all providers (admin)...")
headers = {'Authorization': f'Bearer {admin_token}'}
response = requests.get(f"{BASE_URL}/providers/", headers=headers)
provider_id = response.json()['results'][0]['id']
print(f"Found provider ID: {provider_id}\n")

# Step 5: Approve provider
print("5. Approving provider...")
response = requests.post(
    f"{BASE_URL}/providers/{provider_id}/approve/",
    headers=headers,
    json={'action': 'approve'}
)
print(f"Response: {response.json()}\n")

print("✓ All tests completed!")
```

---

## Troubleshooting

### Issue: "No file uploaded"
- Ensure file fields are named correctly: `documents[0][uploaded_file]`
- Use proper file objects in Postman/curl

### Issue: "Authentication failed"
- Verify JWT token is valid and not expired
- Check Authorization header format: `Bearer <token>`

### Issue: "Invalid document type"
- Ensure document types match: `company_registration`, `company_pan_vat`
- Check DocumentType choices in model

### Issue: "Email not sent"
- Check EMAIL_BACKEND in settings
- For development, check console output
- For production, verify SMTP settings

---

## Next: Frontend Integration

After API testing, integrate with frontend:

```javascript
// Example React/Next.js integration
const registerCourier = async (formData) => {
  const response = await fetch('/api/accounts/providers/register/', {
    method: 'POST',
    body: formData, // FormData with files
  });
  return response.json();
};
```
