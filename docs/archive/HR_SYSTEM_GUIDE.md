# 📋 EMPLOYEE MANAGEMENT (HR) SYSTEM - COMPLETE GUIDE

## 🎯 Overview

Your hotel has a **full-featured HR Management System** with 23+ modules covering the entire employee lifecycle from recruitment to payroll.

---

## 🏗️ SYSTEM ARCHITECTURE

### Backend (Django - `/backend/hr/`)
```
hr/
├── models.py          # Employee, Department, Position, Attendance, Leave, Shift, Payroll
├── views.py           # REST API endpoints
├── serializers.py     # Data transformation
├── permissions.py     # Role-based access control
├── urls.py            # API routing
└── management/
    └── commands/
        └── seed_hr_demo.py  # Demo data generator
```

### Frontend (React - `/src/pages/hr/`)
```
23 HR Pages:
├── HRDashboard.tsx           # Main HR overview
├── HREmployees.tsx           # Employee directory & management
├── HREmployeeDetail.tsx      # Individual employee profile
├── HRAttendance.tsx          # Clock in/out, timesheet
├── HRLeaves.tsx              # Leave requests & approvals
├── HRShifts.tsx              # Shift scheduling
├── HRPayroll.tsx             # Salary processing
├── HRRecruitment.tsx         # Job postings & candidates
├── HRTrainingManagement.tsx  # Training programs
├── HRPerformanceReview.tsx   # Employee evaluations
├── HRIdCard.tsx              # Employee ID card generation
├── HRLoans.tsx               # Staff loan management
└── ... (11 more modules)
```

---

## 👤 EMPLOYEE DATA STRUCTURE

### Core Identity
- Employee ID (unique)
- Full name (first, middle, last)
- Gender, DOB, Place of birth
- Nationality, National ID
- Marital status, Religion, Blood type

### Contact Information
- Work email (unique)
- Personal email
- Phone (primary + alternative)
- Work extension
- Address, Sub-city/Zone
- Emergency contact (name + phone)

### Employment Details
- Department & Position
- Role (staff/supervisor/manager/hr_officer)
- Supervisor (hierarchical structure)
- Hire date, Termination date
- Contract type (permanent/contract/part-time/internship/probation)
- Employment type (full-time/part-time/remote/hybrid)
- Status (active/inactive/on_leave/terminated/probation)

### Payroll & Compensation
- Basic salary
- Transport allowance
- Housing allowance
- Pay grade level
- Bank account details
- Payment method (bank transfer/cash/mobile money)
- Tax ID (TIN)

### Biometric & Attendance
- Fingerprint devices integration
- Attendance tracking
- Shift assignments
- Overtime calculations

---

## 🎯 KEY FEATURES

### 1. **Employee Management** (`HREmployees.tsx`)
- ✅ Add/Edit/Delete employees
- ✅ Search & filter by department/position/status
- ✅ Bulk import via CSV
- ✅ Export employee data
- ✅ Profile photos
- ✅ Document attachments

### 2. **Attendance System** (`HRAttendance.tsx`)
- ✅ Biometric device integration
- ✅ Manual clock in/out
- ✅ Real-time attendance monitoring
- ✅ Late arrival tracking
- ✅ Early departure tracking
- ✅ Overtime calculations
- ✅ Monthly attendance reports

### 3. **Leave Management** (`HRLeaves.tsx`)
- ✅ Leave request submission
- ✅ Multi-level approval workflow
- ✅ Leave balance tracking
- ✅ Leave types (annual, sick, maternity, paternity, unpaid)
- ✅ Leave calendar view
- ✅ Email notifications
- ✅ Leave history

### 4. **Shift Management** (`HRShifts.tsx`)
- ✅ Shift templates (morning, afternoon, night)
- ✅ Shift assignments
- ✅ Shift swaps & coverage
- ✅ Shift calendar view
- ✅ Automatic scheduling

### 5. **Payroll System** (`HRPayroll.tsx`)
- ✅ Monthly salary processing
- ✅ Allowances & deductions
- ✅ Overtime pay
- ✅ Tax calculations
- ✅ Payslip generation (PDF)
- ✅ Bank file export
- ✅ Payroll reports

### 6. **Recruitment** (`HRRecruitment.tsx`)
- ✅ Job posting management
- ✅ Candidate tracking
- ✅ Application workflow
- ✅ Interview scheduling
- ✅ Offer letter generation
- ✅ Onboarding pipeline

### 7. **Training & Development** (`HRTrainingManagement.tsx`)
- ✅ Training programs
- ✅ Course enrollment
- ✅ Training calendar
- ✅ Certificates
- ✅ Skills tracking
- ✅ Training budget

### 8. **Performance Reviews** (`HRPerformanceReview.tsx`)
- ✅ Review cycles
- ✅ Goal setting
- ✅ Self-assessment
- ✅ Manager evaluation
- ✅ 360-degree feedback
- ✅ Performance ratings

### 9. **Employee ID Cards** (`HRIdCard.tsx`)
- ✅ Professional ID card design
- ✅ QR code integration
- ✅ Photo upload
- ✅ Print-ready PDF export
- ✅ Bulk generation

### 10. **Staff Loans** (`HRLoans.tsx`)
- ✅ Loan application
- ✅ Approval workflow
- ✅ Repayment schedules
- ✅ Automatic payroll deduction
- ✅ Loan balance tracking

---

## 🔐 ROLE-BASED ACCESS

### Staff
- View own profile
- Clock in/out
- Submit leave requests
- View payslips
- Apply for loans

### Supervisor
- View team members
- Approve leave (1st level)
- View team attendance
- Assign shifts

### Manager
- Approve leave (2nd level)
- Process payroll
- Generate reports
- Manage team performance

### HR Officer (Full Access)
- All employee operations
- System configuration
- Recruitment management
- Training administration
- Full reporting access

---

## 📊 REPORTS & ANALYTICS

### Available Reports (`HRReports.tsx`)
1. **Headcount Report** - By department/position
2. **Attendance Summary** - Daily/weekly/monthly
3. **Leave Balance Report** - Current balances
4. **Payroll Report** - Monthly costs
5. **Turnover Report** - Hiring/termination trends
6. **Performance Summary** - Rating distribution
7. **Training Report** - Completion rates
8. **Demographic Report** - Age/gender distribution

---

## 🔗 API ENDPOINTS

```
Base: /api/hr/

# Employees
GET    /api/hr/employees/              # List all
POST   /api/hr/employees/              # Create
GET    /api/hr/employees/{id}/         # Details
PUT    /api/hr/employees/{id}/         # Update
DELETE /api/hr/employees/{id}/         # Delete

# Attendance
POST   /api/hr/attendance/clock-in/
POST   /api/hr/attendance/clock-out/
GET    /api/hr/attendance/today/
GET    /api/hr/attendance/report/

# Leaves
GET    /api/hr/leaves/                 # List
POST   /api/hr/leaves/                 # Create request
POST   /api/hr/leaves/{id}/approve/
POST   /api/hr/leaves/{id}/reject/

# Shifts
GET    /api/hr/shifts/
POST   /api/hr/shifts/assign/

# Payroll
POST   /api/hr/payroll/process/
GET    /api/hr/payroll/payslip/{id}/
```

---

## 🚀 QUICK START

### 1. Seed Demo Data
```bash
cd backend
python manage.py seed_hr_demo
```

### 2. Access HR Module
- Navigate to: `http://localhost:5173/admin/hr`
- Login with admin credentials
- View HR Dashboard

### 3. Common Tasks

**Add New Employee:**
1. Go to HR → Employees
2. Click "+ New Employee"
3. Fill in required fields
4. Upload photo (optional)
5. Save

**Process Monthly Payroll:**
1. Go to HR → Payroll
2. Select month
3. Review calculations
4. Click "Process Payroll"
5. Generate payslips

**Approve Leave Request:**
1. Go to HR → Leaves
2. View pending requests
3. Click request
4. Approve/Reject with comment

---

## 📱 MOBILE FEATURES

### Employee Self-Service (Staff Dashboard)
- Mobile-responsive design
- Quick clock in/out
- Leave balance view
- Request leave
- View payslips
- Update profile

---

## 🔧 CONFIGURATION

### Admin Panel (`AdminHRConfig.tsx`)
- Department management
- Position definitions
- Leave types & policies
- Shift templates
- Payroll settings
- Tax brackets
- Allowance types
- Holiday calendar

---

## 📈 BENEFITS

✅ **Automated Processes** - Reduce manual HR work
✅ **Real-time Data** - Instant access to HR metrics
✅ **Compliance** - Track all regulatory requirements
✅ **Cost Control** - Monitor labor costs
✅ **Employee Satisfaction** - Self-service reduces delays
✅ **Audit Trail** - Complete history of all changes
✅ **Reporting** - Data-driven HR decisions

---

## 🎓 ADDITIONAL MODULES

- **HRCalendar** - Visual schedule overview
- **HRMonitor** - Real-time attendance dashboard
- **HRDevices** - Biometric device management
- **HRAnalytics** - Advanced HR analytics
- **HREmployeeDocuments** - Document management
- **HREmployeeOnboarding** - New hire checklist
- **HRSystemOverview** - System health monitoring

---

## 📞 SUPPORT

For HR system questions:
- Documentation: `/backend/hr/README.md`
- API Docs: `http://localhost:8000/api/docs/`
- Django Admin: `http://localhost:8000/admin/hr/`

---

Generated: 2025-06-01
System: Bloom Addis Hotel Management System