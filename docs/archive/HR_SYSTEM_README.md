# Hotel HR Management System

## 🏨 Complete HR System Documentation

This is a comprehensive HR (Human Resources) management system for hotel operations, featuring employee management, attendance tracking, shift scheduling, payroll processing, and leave management.

---

## 📋 Table of Contents

1. [Features](#features)
2. [System Architecture](#system-architecture)
3. [Installation & Setup](#installation--setup)
4. [Usage Guide](#usage-guide)
5. [Validation Rules](#validation-rules)
6. [API Endpoints](#api-endpoints)
7. [Testing](#testing)
8. [Troubleshooting](#troubleshooting)

---

## ✨ Features

### 👥 Employee Management
- Complete employee records (personal info, contact, documents)
- Employee status tracking (active, inactive, on leave)
- Department and position assignment
- Document management (contracts, IDs, certificates, CVs)
- Profile photo upload
- Biometric integration (fingerprint, RFID cards)

### ⏰ Attendance Tracking
- Daily check-in/check-out recording
- Multiple status types (present, late, absent, on_leave, half_day)
- Automatic working hours calculation
- Overtime tracking
- Late arrival monitoring
- Shift-based attendance
- Real-time attendance dashboard

### 🔄 Shift Management
- Multiple shift types (morning, evening, night, rotational)
- Flexible shift scheduling
- Department-specific shifts
- Day-of-week configuration
- Break time management
- Shift assignment tracking

### 💰 Payroll Processing
- Monthly payroll generation
- Automatic salary calculations
- Overtime payment (configurable rates)
- Allowances and bonuses
- Deductions tracking
- Tax calculations (income tax, pension)
- Payslip generation
- Salary history

### 🏖️ Leave Management
- Multiple leave types (annual, sick, maternity, unpaid)
- Leave request workflow
- Approval system
- Leave balance tracking
- Calendar integration

### 📊 Reports & Analytics
- Attendance reports (daily, weekly, monthly)
- Payroll summaries
- Department statistics
- Employee performance metrics
- Leave analysis

### 🔐 Security & Permissions
- Role-based access control
- User authentication (JWT tokens)
- Audit trails
- Data encryption

---

## 🏗️ System Architecture

### Backend (Django + Django REST Framework)
```
backend/
├── hr/
│   ├── models.py          # Database models
│   ├── serializers.py     # API serializers with validation
│   ├── views.py           # API endpoints
│   ├── urls.py            # URL routing
│   ├── tests.py           # Test suite
│   ├── validation_demo.py # Validation examples
│   └── management/
│       └── commands/      # Management commands
├── hotel_backend/
│   ├── settings.py        # Django settings
│   ├── urls.py            # Main URL configuration
│   └── email_service.py   # Email notifications
└── test_api_endpoints.py  # API testing script
```

### Frontend (React + TypeScript)
```
src/
├── pages/hr/
│   ├── HREmployees.tsx    # Employee management
│   ├── HRAttendance.tsx   # Attendance tracking
│   ├── HRShifts.tsx       # Shift management
│   ├── HRPayroll.tsx      # Payroll processing
│   ├── HRLeaves.tsx       # Leave management
│   ├── HRDevices.tsx      # Device management
│   └── HRMonitor.tsx      # Live monitoring
├── context/
│   └── HRContext.tsx      # State management
├── utils/
│   ├── validation.ts      # Validation utilities
│   └── errorHandler.ts    # Error handling
└── types/
    └── hr.ts              # TypeScript types
```

---

## 🚀 Installation & Setup

### Prerequisites
- Python 3.10+
- Node.js 18+
- PostgreSQL (or SQLite for development)

### Backend Setup

1. **Navigate to backend directory**
   ```bash
   cd backend
   ```

2. **Create virtual environment**
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Configure environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your settings
   ```

5. **Run migrations**
   ```bash
   python manage.py migrate
   ```

6. **Create superuser**
   ```bash
   python manage.py createsuperuser
   ```

7. **Start development server**
   ```bash
   python manage.py runserver
   ```

### Frontend Setup

1. **Navigate to frontend directory**
   ```bash
   cd ..  # Back to root
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment**
   ```bash
   cp .env.example .env.local
   # Edit .env.local with API URL
   ```

4. **Start development server**
   ```bash
   npm run dev
   ```

5. **Open browser**
   ```
   http://localhost:5173
   ```

---

## 📖 Usage Guide

### Employee Management

#### Adding a New Employee
1. Navigate to **HR > Employees**
2. Click **"Add Employee"** button
3. Fill in required fields:
   - Employee ID (unique identifier)
   - Full Name
   - Email (valid format)
   - Phone (+251XXXXXXXXX for Ethiopia)
   - Date of Birth (age 16-80)
   - Department & Position
   - Hire Date
   - Basic Salary
4. Optional: Assign shift, add fingerprint/RFID
5. Click **"Add Employee"**

#### Uploading Documents
1. Open employee details
2. Click **"Documents"** tab
3. Drag & drop files or click to browse
4. Select document type (contract, ID, CV, certificate)
5. Enter document name
6. File uploads automatically

### Attendance Tracking

#### Recording Attendance
1. Navigate to **HR > Attendance**
2. Select date and view mode (Today/Week/Month)
3. For each employee:
   - Enter check-in time
   - Enter check-out time
   - System calculates working hours
   - System detects late arrivals
   - System calculates overtime
4. Click **"Save"** to record

#### Bulk Attendance
1. Use **"Mark All Present"** for quick entry
2. Adjust individual records as needed
3. System auto-fills shift times if assigned

### Shift Management

#### Creating a Shift
1. Navigate to **HR > Shifts**
2. Click **"Add Shift"**
3. Enter shift details:
   - Name
   - Start Time - End Time
   - Break Duration (minutes)
   - Days of Week
   - Departments served
4. Click **"Create Shift"**

#### Assigning Shifts
1. Go to employee details
2. Click **"Assign Shift"**
3. Select shift and date range
4. System tracks shift assignments

### Payroll Processing

#### Generating Monthly Payroll
1. Navigate to **HR > Payroll**
2. Click **"Generate Payroll"**
3. Select month and year
4. System auto-calculates:
   - Working days from attendance
   - Overtime hours
   - Deductions for absences
   - Allowances and bonuses
5. Review calculations
6. Click **"Finalize"** to generate payslips

#### Payslip Components
```
Gross Salary = Basic Salary + Allowances + Overtime Pay
Deductions   = Absent Days + Tax + Pension
Net Salary   = Gross Salary - Deductions
```

### Leave Management

#### Requesting Leave
1. Navigate to **HR > Leaves**
2. Click **"Request Leave"**
3. Select:
   - Leave Type
   - Start Date - End Date
   - Reason
4. System calculates days
5. Submit for approval

#### Approving Leave
1. Manager views pending requests
2. Reviews request details
3. Approves or rejects
4. System updates leave balance
5. Employee receives notification

---

## ✅ Validation Rules

### Employee Validation

| Field | Rule | Example |
|-------|------|---------|
| Employee ID | Min 3 chars, unique | `EMP-001` |
| Name | 2-200 chars, required | `John Doe` |
| Email | Valid format, unique | `john@hotel.com` |
| Phone | Starts with `+`, 10-20 chars | `+251912345678` |
| Ethiopian Phone | `+251[79]XXXXXXXX` | `+251912345678` |
| Date of Birth | Age 16-80, not future | `1990-01-01` |
| Hire Date | Not future, after DOB, age ≥16 at hire | `2024-01-01` |
| Basic Salary | 0-1,000,000 ETB, ≥2,500 recommended | `5000.00` |

### Attendance Validation

| Field | Rule | Example |
|-------|------|---------|
| Date | Max 7 days future, max 1 year past | `2024-01-15` |
| Check-in | Valid time format | `09:00` |
| Check-out | After check-in, ≠ check-in | `17:00` |
| Working Hours | 0-24 hours | `8.0` |
| Overtime | 0-12 hours/day | `2.0` |

### Leave Request Validation

| Field | Rule | Example |
|-------|------|---------|
| Start Date | Not >30 days past | `2024-02-01` |
| End Date | After start date | `2024-02-05` |
| Days | 1-365, must match date range | `5` |
| Type | Valid leave type | `annual` |

### Payroll Validation

| Field | Rule | Example |
|-------|------|---------|
| Month | YYYY-MM format | `2024-01` |
| Working Days | 20-31 days | `26` |
| Overtime Rate | 1.0-5.0x | `1.5` |

---

## 🔌 API Endpoints

### Authentication
```
POST   /api/auth/login/          # User login
POST   /api/auth/logout/         # User logout
POST   /api/auth/refresh/        # Refresh token
```

### Employees
```
GET    /api/hr/employees/        # List employees
POST   /api/hr/employees/        # Create employee
GET    /api/hr/employees/{id}/   # Get employee
PUT    /api/hr/employees/{id}/   # Update employee
DELETE /api/hr/employees/{id}/   # Delete employee
PATCH  /api/hr/employees/{id}/toggle-status/  # Toggle status
```

### Attendance
```
GET    /api/hr/attendance/       # List attendance
POST   /api/hr/attendance/       # Record attendance
GET    /api/hr/attendance/{id}/  # Get record
PUT    /api/hr/attendance/{id}/  # Update record
DELETE /api/hr/attendance/{id}/  # Delete record
```

### Shifts
```
GET    /api/hr/shifts/           # List shifts
POST   /api/hr/shifts/           # Create shift
GET    /api/hr/shifts/{id}/      # Get shift
PUT    /api/hr/shifts/{id}/      # Update shift
DELETE /api/hr/shifts/{id}/      # Delete shift
```

### Shift Assignments
```
GET    /api/hr/shift-assignments/     # List assignments
POST   /api/hr/shift-assignments/     # Create assignment
GET    /api/hr/shift-assignments/{id}/  # Get assignment
DELETE /api/hr/shift-assignments/{id}/  # Delete assignment
```

### Payroll
```
GET    /api/hr/payroll-runs/     # List payroll runs
POST   /api/hr/payroll-runs/     # Create run
GET    /api/hr/payslips/         # List payslips
POST   /api/hr/payslips/         # Create payslip
GET    /api/hr/payslips/{id}/    # Get payslip
```

### Leaves
```
GET    /api/hr/leave-requests/   # List requests
POST   /api/hr/leave-requests/   # Create request
GET    /api/hr/leave-requests/{id}/  # Get request
PUT    /api/hr/leave-requests/{id}/  # Update request
PATCH  /api/hr/leave-requests/{id}/approve/  # Approve
PATCH  /api/hr/leave-requests/{id}/reject/   # Reject
```

---

## 🧪 Testing

### Running Backend Tests
```bash
cd backend

# Run all HR tests
python manage.py test hr

# Run specific test
python manage.py test hr.tests.HRPayrollIntegrationTest.test_complete_payroll_workflow

# Run with verbosity
python manage.py test hr -v 2

# Run validation demo
python hr/validation_demo.py

# Test API endpoints
python test_api_endpoints.py
```

### Running Frontend Tests
```bash
# Type checking
npm run type-check

# Build test
npm run build

# Linting
npm run lint
```

### Test Coverage

The test suite covers:
- ✅ Employee CRUD operations
- ✅ Attendance recording and calculations
- ✅ Shift assignment
- ✅ Payroll generation
- ✅ Validation rules (frontend & backend)
- ✅ API endpoints
- ✅ Edge cases and error handling

---

## 🐛 Troubleshooting

### Common Issues

#### 1. **Database Migration Errors**
```bash
# Reset migrations
python manage.py migrate hr zero
python manage.py migrate hr

# Fresh start
python manage.py flush
python manage.py migrate
```

#### 2. **CORS Errors**
- Check `CORS_ALLOWED_ORIGINS` in `settings.py`
- Ensure frontend URL is whitelisted
- Verify API base URL in frontend `.env.local`

#### 3. **Validation Errors**
- Check backend logs: `backend/logs/`
- Review validation rules in `VALIDATION_SUMMARY.md`
- Test with validation demo: `python hr/validation_demo.py`

#### 4. **TypeScript Errors**
```bash
# Check types
npx tsc --noEmit

# Rebuild
rm -rf node_modules package-lock.json
npm install
```

#### 5. **API Connection Errors**
- Verify backend is running: `http://localhost:8000/api/`
- Check network tab in browser DevTools
- Review `errorHandler.ts` logs

### Debug Mode

Enable debug logging:

**Backend (`settings.py`)**:
```python
DEBUG = True
LOGGING = {
    'version': 1,
    'handlers': {
        'console': {
            'class': 'logging.StreamHandler',
        },
    },
    'loggers': {
        'django': {
            'handlers': ['console'],
            'level': 'DEBUG',
        },
    },
}
```

**Frontend**:
```typescript
// In errorHandler.ts
export function logError(error: unknown, context?: string): void {
  console.error(`[Error] ${context}:`, error);
}
```

---

## 📚 Additional Resources

### Documentation Files
- `VALIDATION_SUMMARY.md` - Complete validation rules
- `TEST_CASE_DOCUMENTATION.md` - Test scenarios
- `DEPLOYMENT_GUIDE.md` - Production deployment
- `backend/README.md` - Backend documentation

### Demo Scripts
- `backend/hr/validation_demo.py` - Validation examples
- `backend/test_api_endpoints.py` - API testing

### Utilities
- `src/utils/validation.ts` - Frontend validation
- `src/utils/errorHandler.ts` - Error handling

---

## 🔧 Configuration

### Environment Variables

**Backend (`.env`)**:
```env
DEBUG=True
SECRET_KEY=your-secret-key
DATABASE_URL=postgresql://user:pass@localhost/dbname
CORS_ALLOWED_ORIGINS=http://localhost:5173
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=your-password
```

**Frontend (`.env.local`)**:
```env
VITE_API_URL=http://localhost:8000
VITE_API_TIMEOUT=30000
```

---

## 📈 Performance Tips

1. **Database Indexing**: Ensure indexes on frequently queried fields
2. **Pagination**: Use pagination for large datasets
3. **Caching**: Enable Redis caching for API responses
4. **Lazy Loading**: Load data on-demand in frontend
5. **Batch Operations**: Use bulk create/update for attendance

---

## 🤝 Contributing

Contributions are welcome! Please:
1. Fork the repository
2. Create a feature branch
3. Add tests for new features
4. Ensure all tests pass
5. Submit a pull request

---

## 📝 License

This project is licensed under the MIT License.

---

## 👨‍💻 Support

For issues or questions:
- Check documentation files
- Run validation demo for examples
- Test API endpoints with provided script
- Review error logs
- Contact system administrator

---

**Last Updated**: January 2024  
**Version**: 1.0.0  
**Status**: ✅ Production Ready
