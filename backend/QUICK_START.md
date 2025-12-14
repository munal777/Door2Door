# Quick Start Guide - Courier Registration System

## 🚀 Get Started in 5 Minutes

### Step 1: Run Migrations
```bash
cd backend
python manage.py makemigrations
python manage.py migrate
```

### Step 2: Create System Admin
```bash
python manage.py shell
```
```python
from django.contrib.auth import get_user_model
User = get_user_model()

admin = User.objects.create_user(
    email='admin@door2door.com',
    password='admin123',
    first_name='System',
    last_name='Admin',
    user_type='admin',
    is_staff=True,
    is_superuser=True,
    is_active=True,
    is_verified=True
)
print(f"✓ Admin created: {admin.email}")
exit()
```

### Step 3: Start Server
```bash
python manage.py runserver
```

### Step 4: Test Registration
Open a new terminal and run:

```bash
# Create a test PDF file
echo "Test Document Content" > test_doc.pdf

# Register a courier (Linux/macOS)
curl -X POST http://localhost:8000/api/accounts/providers/register/ \
  -F "name=Test Logistics Ltd" \
  -F "company_email=test@logistics.com" \
  -F "company_phone=+9779841234567" \
  -F "registration_number=TEST001" \
  -F "pan_vat_number=PAN001" \
  -F "address_line=Kathmandu" \
  -F "city=Kathmandu" \
  -F "state=Bagmati" \
  -F "postal_code=44600" \
  -F "country=Nepal" \
  -F "documents[0][document_type]=company_registration" \
  -F "documents[0][document_number]=TEST001" \
  -F "documents[0][uploaded_file]=@test_doc.pdf" \
  -F "documents[1][document_type]=company_pan_vat" \
  -F "documents[1][document_number]=PAN001" \
  -F "documents[1][uploaded_file]=@test_doc.pdf"
```

**For Windows PowerShell:**
```powershell
"Test Document" | Out-File test_doc.pdf
$form = @{
    name = "Test Logistics Ltd"
    company_email = "test@logistics.com"
    company_phone = "+9779841234567"
    registration_number = "TEST001"
    pan_vat_number = "PAN001"
    address_line = "Kathmandu"
    city = "Kathmandu"
    state = "Bagmati"
    postal_code = "44600"
    country = "Nepal"
    "documents[0][document_type]" = "company_registration"
    "documents[0][document_number]" = "TEST001"
    "documents[0][uploaded_file]" = Get-Item "test_doc.pdf"
    "documents[1][document_type]" = "company_pan_vat"
    "documents[1][document_number]" = "PAN001"
    "documents[1][uploaded_file]" = Get-Item "test_doc.pdf"
}
Invoke-RestMethod -Uri "http://localhost:8000/api/accounts/providers/register/" -Method Post -Form $form
```

### Step 5: Get Admin Token
```bash
curl -X POST http://localhost:8000/api/accounts/token/ \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@door2door.com","password":"admin123"}'
```

Copy the `access` token from the response.

### Step 6: View Pending Registrations
```bash
curl http://localhost:8000/api/accounts/providers/ \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN_HERE"
```

### Step 7: Approve the Courier
```bash
curl -X POST http://localhost:8000/api/accounts/providers/1/approve/ \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{"action":"approve"}'
```

### Step 8: Check Server Console
Look at your Django server terminal. You should see the approval email with credentials!

```
Content-Type: text/plain; charset="utf-8"
Subject: Welcome to Door2Door - Your Account is Approved!
From: noreply@door2door.com
To: test@logistics.com

Dear Test Logistics Ltd,

Email: test@logistics.com
Temporary Password: AbC123XyZ456

Login URL: http://localhost:3000/login
```

### Step 9: Login as Courier
```bash
curl -X POST http://localhost:8000/api/accounts/token/ \
  -H "Content-Type: application/json" \
  -d '{"email":"test@logistics.com","password":"AbC123XyZ456"}'
```

✅ **Success!** You now have a working courier registration system!

---

## 📝 What Just Happened?

1. ✓ Created admin user account
2. ✓ Started Django server
3. ✓ Registered a courier with documents
4. ✓ Got admin JWT token
5. ✓ Viewed pending registrations as admin
6. ✓ Approved the courier registration
7. ✓ System automatically created courier admin user
8. ✓ Email sent with credentials (printed to console)
9. ✓ Logged in as courier admin

---

## 🎯 Next Steps

### Test the Django Admin Panel
1. Visit: http://localhost:8000/admin/
2. Login with: admin@door2door.com / admin123
3. View:
   - Courier Providers
   - Document Verifications
   - Users

### Test the API with Postman
1. Import the endpoints from `API_TESTING_GUIDE.md`
2. Test all CRUD operations
3. Try rejection workflow

### Run the Automated Test
```bash
python manage.py shell < test_courier_registration.py
```

---

## 📚 Documentation

- **Complete Guide**: `COURIER_REGISTRATION_GUIDE.md`
- **API Testing**: `API_TESTING_GUIDE.md`
- **Visual Diagrams**: `WORKFLOW_DIAGRAMS.md`
- **Implementation Details**: `IMPLEMENTATION_SUMMARY.md`

---

## 🐛 Troubleshooting

### Issue: "No such file or directory: test_doc.pdf"
**Solution**: Make sure you're in the correct directory or use absolute path

### Issue: "This field may not be blank" for documents
**Solution**: Ensure file upload syntax is correct (`@filepath` for curl)

### Issue: "Authentication credentials were not provided"
**Solution**: Include the Bearer token in Authorization header

### Issue: "Token is invalid or expired"
**Solution**: Generate a new token using the `/token/` endpoint

### Issue: Email not showing
**Solution**: Check your Django server console output, not the terminal where you ran curl

---

## 🎨 Frontend Integration Example

### React/Next.js Registration Form

```javascript
const registerCourier = async (formData) => {
  const data = new FormData();
  
  // Add company details
  data.append('name', formData.name);
  data.append('company_email', formData.email);
  // ... other fields
  
  // Add documents
  formData.documents.forEach((doc, index) => {
    data.append(`documents[${index}][document_type]`, doc.type);
    data.append(`documents[${index}][document_number]`, doc.number);
    data.append(`documents[${index}][uploaded_file]`, doc.file);
  });
  
  const response = await fetch('/api/accounts/providers/register/', {
    method: 'POST',
    body: data,
  });
  
  return response.json();
};
```

---

## 🔧 Configuration Tips

### Production Email Setup (Gmail)

1. Enable 2-Factor Authentication on your Gmail
2. Generate App Password: https://myaccount.google.com/apppasswords
3. Update `.env`:
```env
EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=your-app-password
DEFAULT_FROM_EMAIL=noreply@yourdomain.com
```

### File Storage (AWS S3)

```bash
pip install django-storages boto3
```

```python
# settings.py
DEFAULT_FILE_STORAGE = 'storages.backends.s3boto3.S3Boto3Storage'
AWS_ACCESS_KEY_ID = 'your-key'
AWS_SECRET_ACCESS_KEY = 'your-secret'
AWS_STORAGE_BUCKET_NAME = 'your-bucket'
```

---

## ✅ Checklist

Before going to production:

- [ ] Change all default passwords
- [ ] Set `DEBUG = False` in settings
- [ ] Configure production database (PostgreSQL)
- [ ] Set up proper email backend (SMTP)
- [ ] Configure file storage (S3/Azure Blob)
- [ ] Add CORS settings for frontend
- [ ] Set up HTTPS/SSL
- [ ] Add rate limiting
- [ ] Configure logging
- [ ] Set up monitoring
- [ ] Create backup strategy
- [ ] Add error tracking (Sentry)

---

## 🎉 You're All Set!

Your courier registration system is now ready for development and testing. For more detailed information, check out the other documentation files.

**Happy Coding! 🚀**
