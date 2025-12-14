# 📦 Door2Door - Courier Provider Registration System

A comprehensive Django-based registration and approval system for courier service providers with document verification and automatic account provisioning.

---

## ✨ Features

### Core Functionality
- ✅ **Public Registration**: Courier companies can register with company details and required documents
- ✅ **Document Management**: Upload and verify multiple documents (Registration, PAN/VAT, Business License, etc.)
- ✅ **Admin Approval Workflow**: System admins review and approve/reject registrations
- ✅ **Automatic Account Creation**: Upon approval, system creates courier admin user account
- ✅ **Email Notifications**: Sends credentials and updates via email
- ✅ **Status Tracking**: Real-time registration status checking
- ✅ **Secure Authentication**: JWT-based authentication with role-based permissions

### Technical Highlights
- 🔒 **Security**: Role-based permissions, file validation, secure password generation
- 📧 **Email System**: Console backend for development, SMTP for production
- 📄 **Document Validation**: File type, size validation (max 5MB, PDF/JPEG/PNG only)
- 🎯 **RESTful API**: Clean, well-documented API endpoints
- 📊 **Django Admin**: Full admin panel integration
- 🧪 **Test Scripts**: Comprehensive testing tools included

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
cd backend
pip install -r requirements.txt
```

### 2. Configure Environment
```bash
cp .env.example .env
# Edit .env with your settings
```

### 3. Run Migrations
```bash
python manage.py migrate
```

### 4. Create Admin User
```bash
python manage.py createsuperuser
# Or use the script in QUICK_START.md
```

### 5. Start Server
```bash
python manage.py runserver
```

### 6. Test the System
Follow the complete guide in **[QUICK_START.md](QUICK_START.md)**

---

## 📚 Documentation

| Document | Description |
|----------|-------------|
| **[QUICK_START.md](QUICK_START.md)** | Get started in 5 minutes - step-by-step guide |
| **[COURIER_REGISTRATION_GUIDE.md](accounts/COURIER_REGISTRATION_GUIDE.md)** | Complete feature documentation and workflow |
| **[API_TESTING_GUIDE.md](API_TESTING_GUIDE.md)** | API testing with curl, Postman, and Python |
| **[WORKFLOW_DIAGRAMS.md](WORKFLOW_DIAGRAMS.md)** | Visual diagrams of the system flow |
| **[IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md)** | Technical implementation details |

---

## 🔗 API Endpoints

### Public Endpoints (No Auth Required)
```
POST   /api/accounts/providers/register/       - Register courier provider
GET    /api/accounts/providers/check-status/   - Check registration status
```

### Admin Endpoints (Requires Admin Token)
```
GET    /api/accounts/providers/                - List all providers
GET    /api/accounts/providers/<id>/           - Get provider details
POST   /api/accounts/providers/<id>/approve/   - Approve/reject provider
```

### Authentication
```
POST   /api/accounts/token/                    - Get JWT token (login)
```

---

## 🗂️ Project Structure

```
backend/
├── accounts/
│   ├── models/
│   │   ├── user.py                    # User model with types
│   │   ├── provider.py                # CourierProvider model
│   │   ├── document.py                # DocumentVerification model
│   │   └── ...
│   ├── serializers/
│   │   ├── provider.py                # Provider registration & approval
│   │   └── ...
│   ├── views/
│   │   ├── provider.py                # Provider API views
│   │   └── ...
│   ├── urls/
│   │   ├── providers.py               # Provider URL routing
│   │   └── ...
│   ├── COURIER_REGISTRATION_GUIDE.md  # Feature documentation
│   └── admin.py                       # Django admin configuration
├── myproject/
│   ├── settings.py                    # Django settings (updated)
│   └── urls.py
├── media/                             # Uploaded documents storage
├── API_TESTING_GUIDE.md               # API testing guide
├── QUICK_START.md                     # Quick start guide
├── WORKFLOW_DIAGRAMS.md               # Visual workflow diagrams
├── IMPLEMENTATION_SUMMARY.md          # Implementation details
├── test_courier_registration.py       # Test script
├── .env.example                       # Environment variables template
├── requirements.txt                   # Python dependencies
└── README.md                          # This file
```

---

## 💻 Technology Stack

- **Framework**: Django 5.2.8
- **REST API**: Django REST Framework 3.16.1
- **Authentication**: JWT (djangorestframework-simplejwt 5.5.1)
- **Database**: SQLite (dev), PostgreSQL (production)
- **File Storage**: Local filesystem (dev), S3/Azure Blob (production)
- **Email**: Console backend (dev), SMTP (production)

---

## 🔄 Workflow Overview

```
1. Courier registers with documents
   └─> Status: UNDER_REVIEW

2. Admin reviews and approves
   ├─> Documents marked as APPROVED
   ├─> Status changed to ACTIVE
   ├─> User account created automatically
   └─> Email sent with credentials

3. Courier logs in
   └─> Access courier dashboard
```

See **[WORKFLOW_DIAGRAMS.md](WORKFLOW_DIAGRAMS.md)** for detailed visual workflows.

---

## 🧪 Testing

### Run Automated Test
```bash
python manage.py shell < test_courier_registration.py
```

### Manual API Testing
See **[API_TESTING_GUIDE.md](API_TESTING_GUIDE.md)** for:
- curl commands
- PowerShell examples
- Postman collections
- Python test scripts

### Test Data
```python
# Company Details
Name: Test Logistics Ltd
Email: test@logistics.com
Registration: TEST001

# Required Documents
- Company Registration Certificate
- PAN/VAT Certificate
```

---

## 🔒 Security Features

1. **Authentication**: JWT token-based authentication
2. **Authorization**: Role-based access control (RBAC)
3. **File Validation**: Size and type restrictions
4. **Password Generation**: 12-character secure random passwords
5. **Email Verification**: Credentials sent only to registered email
6. **Unique Constraints**: Email and registration number must be unique

---

## 📧 Email Configuration

### Development (Console Backend)
Emails are printed to the Django console - perfect for testing!

```env
EMAIL_BACKEND=django.core.mail.backends.console.EmailBackend
```

### Production (SMTP)
Configure in `.env`:

```env
EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=your-app-password
DEFAULT_FROM_EMAIL=noreply@door2door.com
```

---

## 🎯 User Roles

| Role | Type | Permissions |
|------|------|-------------|
| **Consumer** | `consumer` | Order services |
| **Courier Admin** | `courier_company_admin` | Manage company, staff, riders |
| **Courier Operations** | `courier_operations` | Manage daily operations |
| **Rider** | `rider` | Accept and deliver orders |
| **System Admin** | `admin` | Approve providers, manage system |

---

## 🔧 Environment Variables

Create `.env` from `.env.example`:

```env
# Django
DJANGO_SECRET_KEY=your-secret-key
DEBUG=True

# Database (Optional - SQLite by default)
USE_POSTGRESQL=False

# Email
EMAIL_BACKEND=django.core.mail.backends.console.EmailBackend
DEFAULT_FROM_EMAIL=noreply@door2door.com

# Frontend
FRONTEND_URL=http://localhost:3000
```

---

## 📦 Installation

### Requirements
- Python 3.8+
- pip
- virtualenv (recommended)

### Setup
```bash
# Clone repository
git clone <repository-url>
cd backend

# Create virtual environment
python -m venv door2door-env
source door2door-env/bin/activate  # On Windows: door2door-env\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your settings

# Run migrations
python manage.py migrate

# Create superuser
python manage.py createsuperuser

# Start server
python manage.py runserver
```

---

## 🚀 Deployment

### Pre-Production Checklist
- [ ] Set `DEBUG = False`
- [ ] Configure production database (PostgreSQL)
- [ ] Set up file storage (S3/Azure Blob)
- [ ] Configure SMTP email backend
- [ ] Add CORS settings for frontend
- [ ] Set up HTTPS/SSL
- [ ] Configure logging and monitoring
- [ ] Add rate limiting
- [ ] Set up backups

### Production Settings
```python
# settings.py
DEBUG = False
ALLOWED_HOSTS = ['your-domain.com']

# Use environment variables for sensitive data
SECRET_KEY = os.environ.get('DJANGO_SECRET_KEY')
```

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

---

## 👥 Team

- **Backend Developer**: [Your Name]
- **Project**: Door2Door - Final Year Project
- **Institution**: [Your University]

---

## 📞 Support

- **Documentation**: See documentation files in this directory
- **Issues**: Open an issue on GitHub
- **Email**: support@door2door.com

---

## 🎉 Acknowledgments

- Django & Django REST Framework communities
- All contributors and testers
- Project advisors and mentors

---

## 📈 Roadmap

### Phase 1 (Completed ✅)
- [x] Courier provider registration
- [x] Document upload and verification
- [x] Admin approval workflow
- [x] Automatic user account creation
- [x] Email notifications
- [x] Complete API documentation

### Phase 2 (Upcoming)
- [ ] Rider registration with documents
- [ ] Multi-level approval process
- [ ] Document expiry tracking
- [ ] Re-submission workflow for rejected applications
- [ ] SMS notifications
- [ ] Advanced analytics dashboard

### Phase 3 (Future)
- [ ] Mobile app integration
- [ ] Real-time notifications
- [ ] Advanced reporting
- [ ] Multi-language support
- [ ] Third-party integrations

---

## 🏆 Features Highlights

```
✨ Production-Ready      📱 Mobile-Friendly API
🔒 Secure by Default    📧 Email Integration  
🎯 RESTful Design       🧪 Well-Tested
📚 Well-Documented      🚀 Easy to Deploy
```

---

**Built with ❤️ for Door2Door Final Year Project**

---

**Last Updated**: December 14, 2025
