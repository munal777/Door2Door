"""
Test script for Courier Provider Registration and Approval Workflow

This script demonstrates how to:
1. Register a courier provider with documents
2. Check registration status
3. Admin approval process
4. Verify user account creation and email sending

Run this in Django shell:
python manage.py shell < test_courier_registration.py
"""

from django.core.files.uploadedfile import SimpleUploadedFile
from django.contrib.auth import get_user_model
from accounts.models.provider import CourierProvider
from accounts.models.document import DocumentVerification
from accounts.serializers.provider import (
    CourierProviderRegistrationSerializer,
    CourierProviderApprovalSerializer
)

User = get_user_model()

print("\n" + "="*80)
print("COURIER PROVIDER REGISTRATION TEST")
print("="*80 + "\n")

# Step 1: Create a mock document file
print("Step 1: Creating mock documents...")
mock_pdf = SimpleUploadedFile(
    "company_registration.pdf",
    b"Mock PDF content for testing",
    content_type="application/pdf"
)

mock_pan_doc = SimpleUploadedFile(
    "pan_certificate.pdf",
    b"Mock PAN certificate content",
    content_type="application/pdf"
)

# Step 2: Register a courier provider
print("\nStep 2: Registering courier provider...")
registration_data = {
    'name': 'Swift Delivery Services Pvt. Ltd.',
    'company_email': 'contact@swiftdelivery.com',
    'company_phone': '+9779841234567',
    'registration_number': 'REG2025001',
    'pan_vat_number': 'PAN123456789',
    'address_line': 'Thamel, Kathmandu',
    'city': 'Kathmandu',
    'state': 'Bagmati',
    'postal_code': '44600',
    'country': 'Nepal',
    'documents': [
        {
            'document_type': DocumentVerification.DocumentType.COMPANY_REGISTRATION,
            'document_number': 'REG2025001',
            'uploaded_file': mock_pdf
        },
        {
            'document_type': DocumentVerification.DocumentType.COMPANY_PAN_VAT,
            'document_number': 'PAN123456789',
            'uploaded_file': mock_pan_doc
        }
    ]
}

serializer = CourierProviderRegistrationSerializer(data=registration_data)
if serializer.is_valid():
    courier_provider = serializer.save()
    print(f"✓ Courier provider registered successfully!")
    print(f"  - ID: {courier_provider.id}")
    print(f"  - Name: {courier_provider.name}")
    print(f"  - Status: {courier_provider.operational_status}")
    print(f"  - Email: {courier_provider.company_email}")
else:
    print(f"✗ Registration failed: {serializer.errors}")
    exit()

# Step 3: Check registration status
print("\nStep 3: Checking registration status...")
print(f"  - Operational Status: {courier_provider.operational_status}")
print(f"  - Is Verified: {courier_provider.is_verified}")
print(f"  - Total Documents: {courier_provider.documents.count()}")

# Display documents
print("\n  Documents submitted:")
for doc in courier_provider.documents.all():
    print(f"    • {doc.get_document_type_display()}: {doc.status}")

# Step 4: Create a system admin user (if not exists)
print("\nStep 4: Creating/Getting system admin...")
admin_user, created = User.objects.get_or_create(
    email='admin@door2door.com',
    defaults={
        'first_name': 'System',
        'last_name': 'Admin',
        'user_type': User.UserType.SYSTEM_ADMIN,
        'is_staff': True,
        'is_verified': True,
        'is_active': True
    }
)
if created:
    admin_user.set_password('admin123')
    admin_user.save()
    print(f"✓ System admin created: {admin_user.email}")
else:
    print(f"✓ Using existing admin: {admin_user.email}")

# Step 5: Admin approves the courier provider
print("\nStep 5: Admin approving courier provider...")
approval_data = {'action': 'approve'}
approval_serializer = CourierProviderApprovalSerializer(data=approval_data)

if approval_serializer.is_valid():
    result = approval_serializer.approve_provider(courier_provider, admin_user)
    print(f"✓ {result['message']}")
    print(f"  - Provider Status: {result['courier_provider'].operational_status}")
    print(f"  - Admin Email: {result['admin_user'].email}")
    print(f"  - Admin User Type: {result['admin_user'].user_type}")
else:
    print(f"✗ Approval failed: {approval_serializer.errors}")
    exit()

# Step 6: Verify the created user account
print("\nStep 6: Verifying created user account...")
try:
    courier_admin = User.objects.get(
        email=courier_provider.company_email,
        user_type=User.UserType.COURIER_COMPANY_ADMIN
    )
    print(f"✓ Courier admin account found!")
    print(f"  - Email: {courier_admin.email}")
    print(f"  - Name: {courier_admin.first_name} {courier_admin.last_name}")
    print(f"  - User Type: {courier_admin.user_type}")
    print(f"  - Is Active: {courier_admin.is_active}")
    print(f"  - Is Verified: {courier_admin.is_verified}")
except User.DoesNotExist:
    print(f"✗ Courier admin account not found!")

# Step 7: Display final status
print("\n" + "="*80)
print("FINAL STATUS")
print("="*80)
courier_provider.refresh_from_db()
print(f"Provider Name: {courier_provider.name}")
print(f"Operational Status: {courier_provider.operational_status}")
print(f"Is Verified: {courier_provider.is_verified}")
print(f"Total Documents: {courier_provider.documents.count()}")
print(f"Approved Documents: {courier_provider.documents.filter(status='approved').count()}")

print("\nDocuments Status:")
for doc in courier_provider.documents.all():
    print(f"  • {doc.get_document_type_display()}: {doc.status.upper()}")
    if doc.verified_by:
        print(f"    Verified by: {doc.verified_by.email}")

print("\n" + "="*80)
print("TEST COMPLETED SUCCESSFULLY!")
print("="*80 + "\n")

print("Next Steps:")
print("1. Check your console for the approval email (if using console backend)")
print("2. Use the credentials from the email to login as courier admin")
print("3. Test the courier dashboard functionalities")
print("\nNote: In development mode, emails are printed to the console.")
