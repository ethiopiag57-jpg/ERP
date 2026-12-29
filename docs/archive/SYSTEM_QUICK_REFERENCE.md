# System Quick Reference - Bloom Addis Hotel

## 🎯 Quick Access

| Need | Go To | Action |
|------|-------|--------|
| Create user account | `/admin/accounts` | Load employees → Create Account |
| Assign role | `/admin/accounts` | Select role dropdown → Save |
| Create custom role | `/admin/role-permissions` | Click "New Role" |
| Edit permissions | `/admin/role-permissions` | Click role → Check permissions → Save |
| Check-in guest | `/admin/front-office` | Find booking → Check-in |
| View reports | `/admin/reports` | Select report type |
| Manage employees | `/admin/hr-employees` | Add/Edit/Delete |
| Process payroll | `/admin/hr-payroll` | Select period → Process |

---

## 👥 7 Roles Quick Reference

```
┌─────────────────────────────────────────────────────┐
│ Role                  │ Perms │ Main Access         │
├───────────────────────┼───────┼─────────────────────┤
│ guest                 │   0   │ Website booking     │
│ receptionist          │   8   │ Front desk          │
│ staff                 │   5   │ Basic operations    │
│ hr_manager            │  15   │ HR module           │
│ front_office_manager  │  15   │ Front office        │
│ restaurant_manager    │   8   │ Restaurant          │
│ admin                 │  43   │ Accounts & roles    │
└─────────────────────────────────────────────────────┘
```

---

## 🔐 Login Methods

### Method 1: Email
```
Email: user@example.com
Password: User@123
```

### Method 2: Employee ID
```
Employee ID: EMP001
Password: User@123
```

---

## 📊 Permission Categories (43 Total)

```
Bookings:     6 permissions
Rooms:        5 permissions
Guests:       4 permissions
HR:          15 permissions (incl. devices)
Restaurant:   8 permissions
Reports:      3 permissions
Admin:        3 permissions
───────────────────────────
TOTAL:       43 permissions
```

---

## 🚀 Common Tasks

### Task 1: Create Employee Account
1. HR creates employee in `/admin/hr-employees`
2. Admin goes to `/admin/accounts`
3. Click "Load Employees"
4. Find employee → Click "Create Account"
5. Select role → Account created
6. Password: `Firstname@123`

### Task 2: Create Custom Role
1. Go to `/admin/role-permissions`
2. Click "New Role"
3. Enter key: `finance_manager`
4. Enter name: `Finance Manager`
5. Click "Create Role"
6. Select role → Assign permissions → Save

### Task 3: Assign Permissions
1. Go to `/admin/role-permissions`
2. Click role from list
3. Check/uncheck permissions
4. Click "Save"

### Task 4: Check-in Guest
1. Go to `/admin/front-office`
2. Find booking (by confirmation code or name)
3. Click "Check-in" button
4. Confirm details → Complete check-in

### Task 5: Process Payroll
1. Go to `/admin/hr-payroll`
2. Select pay period
3. Review calculations
4. Click "Process Payroll"
5. Confirm → Payroll processed

---

## 🔧 Admin Sidebar by Role

### Admin Role:
```
• Accounts
• Role Permissions
```

### Front Office Manager:
```
• Dashboard
• Front Office
• Bookings
• Guests
• Rooms
• Analytics
• Reports
```

### HR Manager:
```
• Dashboard
• HR Dashboard
• Employees
• Attendance
• Live Monitor
• Fingerprint Devices
• Leave Management
• HR Reports
• Shifts
• Payroll
```

### Restaurant Manager:
```
• Menu
• Tables
• Orders
• QR Codes
• Restaurant Reports
• Restaurant Settings
```

### Receptionist:
```
• Front Office
• Bookings
• Guests
• Rooms
```

### Staff:
```
• Front Office
• Bookings
• Guests
```

---

## 📱 API Endpoints (Most Used)

### Authentication
```
POST /api/v1/auth/login/
POST /api/v1/auth/logout/
```

### Admin
```
GET  /api/v1/auth/admin/users/
POST /api/v1/auth/admin/users/
POST /api/v1/auth/admin/create-from-employee/<id>/
POST /api/v1/auth/admin/assign-role/<id>/

GET  /api/v1/auth/admin/role-permissions/
POST /api/v1/auth/admin/role-permissions/
PUT  /api/v1/auth/admin/role-permissions/<role>/
DELETE /api/v1/auth/admin/role-permissions/<role>/
```

### Bookings
```
GET  /api/v1/bookings/
POST /api/v1/bookings/
POST /api/v1/bookings/<id>/checkin/
POST /api/v1/bookings/<id>/checkout/
```

### HR
```
GET  /api/v1/hr/employees/
POST /api/v1/hr/employees/
GET  /api/v1/hr/attendance/
GET  /api/v1/hr/devices/
```

---

## 🧪 Testing Commands

```bash
# Apply migrations
python manage.py migrate

# Initialize permissions
python manage.py init_role_permissions

# Create demo staff
python manage.py create_demo_staff

# Test role management
python test_role_management.py

# Test employee login
python test_employee_login.py

# Start servers
python manage.py runserver  # Backend
npm run dev                 # Frontend
```

---

## 🔑 Default Passwords

### Demo Staff Accounts:
```
Password: demo123

Accounts:
• EMP001 - receptionist
• EMP002 - staff
• EMP003 - hr_manager
• EMP004 - front_office_manager
```

### Admin-Created Accounts:
```
Format: Firstname@123

Examples:
• John Doe → John@123
• Sarah Smith → Sarah@123
• Ahmed Ali → Ahmed@123
```

---

## 📋 Built-in Roles (Cannot Delete)

```
✓ guest
✓ receptionist
✓ staff
✓ hr_manager
✓ front_office_manager
✓ restaurant_manager
✓ admin
```

---

## ⚙️ Admin Settings Tabs

| Tab | Configure |
|-----|-----------|
| **General** | Hotel name, address, contact, currency, tax |
| **Hours** | Check-in/out, dining hours, facility hours |
| **Policies** | Cancellation, minimum stay, house rules |
| **Access** | WiFi name & password |
| **Facilities** | Room amenities |

---

## 🎨 Permission Naming Pattern

```
module.action
module.category.action

Examples:
• bookings.view
• hr.employees.create
• restaurant.menu.manage
```

---

## 📍 Page URLs by Role

### Admin:
- `/admin/accounts` - Account management
- `/admin/role-permissions` - Role configuration

### Front Office Manager:
- `/admin` - Dashboard
- `/admin/front-office` - Operations
- `/admin/bookings` - Bookings
- `/admin/guests` - Guests
- `/admin/rooms` - Rooms
- `/admin/analytics` - Analytics
- `/admin/reports` - Reports

### HR Manager:
- `/admin/hr` - HR Dashboard
- `/admin/hr-employees` - Employees
- `/admin/hr-attendance` - Attendance
- `/admin/hr-monitor` - Live Monitor
- `/admin/hr-devices` - Devices
- `/admin/hr-leaves` - Leaves
- `/admin/hr-reports` - Reports
- `/admin/hr-shifts` - Shifts
- `/admin/hr-payroll` - Payroll

### Restaurant Manager:
- `/admin/restaurant-menu` - Menu
- `/admin/restaurant-tables` - Tables
- `/admin/restaurant-orders` - Orders
- `/admin/restaurant-qrcodes` - QR Codes
- `/admin/restaurant-reports` - Reports

### Receptionist/Staff:
- `/admin/front-office` - Front Office
- `/admin/bookings` - Bookings
- `/admin/guests` - Guests
- `/admin/rooms` - Rooms (view only)

---

## 🆘 Troubleshooting

### "Access Restricted" Message:
→ User role doesn't have permission for that page
→ Admin needs to assign appropriate role or add permissions

### Cannot Login:
→ Check email/employee ID is correct
→ Check password format: `Firstname@123`
→ Verify account is active

### Cannot Create Account from Employee:
→ Verify employee exists in HR module
→ Verify employee doesn't already have account
→ Only admin can create accounts

### Cannot Delete Role:
→ Built-in roles are protected
→ Only custom roles can be deleted
→ Ensure no users have that role

### Permissions Not Working:
→ Logout and login again (refresh JWT token)
→ Verify role has correct permissions in role-permissions page
→ Clear browser cache

---

## 📚 Documentation Files

| File | Purpose |
|------|---------|
| `COMPLETE_SYSTEM_DOCUMENTATION.md` | Full system guide |
| `ROLE_MANAGEMENT_COMPLETE.md` | Role system details |
| `RECEPTIONIST_ROLE_ADDED.md` | Receptionist role info |
| `EMPLOYEE_LOGIN_SUMMARY.md` | Login guide |
| `ADMIN_SIDEBAR_GUIDE.md` | Sidebar reference |
| `SYSTEM_QUICK_REFERENCE.md` | This file |

---

## ✅ Status

- ✅ 7 built-in roles configured
- ✅ 43 permissions available
- ✅ Custom role creation enabled
- ✅ Employee login working
- ✅ Account management complete
- ✅ Permission system active
- ✅ All modules integrated
- ✅ Documentation complete

**System Ready for Production** 🎉

---

**Quick Help**: See `COMPLETE_SYSTEM_DOCUMENTATION.md` for detailed information.
