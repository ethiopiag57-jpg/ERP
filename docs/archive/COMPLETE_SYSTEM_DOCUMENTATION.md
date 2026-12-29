# Complete System Documentation - Bloom Addis Hotel

## 📋 Table of Contents

1. [System Overview](#system-overview)
2. [Role-Based Access Control](#role-based-access-control)
3. [User Roles (7 Total)](#user-roles)
4. [Permissions System (43 Permissions)](#permissions-system)
5. [Admin Features](#admin-features)
6. [Employee Login System](#employee-login-system)
7. [API Endpoints](#api-endpoints)
8. [Frontend Pages](#frontend-pages)
9. [Testing & Deployment](#testing--deployment)

---

## System Overview

### Technology Stack:
- **Frontend**: React 18 + TypeScript + Vite
- **Backend**: Django 4.2 + Django REST Framework
- **Database**: SQLite (development) / PostgreSQL (production)
- **Authentication**: JWT (JSON Web Tokens)
- **Styling**: Tailwind CSS

### Key Features:
✅ Hotel booking system
✅ Room management
✅ Guest management
✅ HR & Payroll system
✅ Restaurant management
✅ Fingerprint attendance
✅ Role-based permissions
✅ Employee account management
✅ Custom role creation
✅ Real-time reporting

---

## Role-Based Access Control

### 7 Built-in Roles:

| Role | Code | Permissions | Access Level |
|------|------|------------|--------------|
| **Guest** | `guest` | 0 | Website booking only |
| **Receptionist** | `receptionist` | 8 | Front desk operations |
| **Staff** | `staff` | 5 | Basic employee access |
| **HR Manager** | `hr_manager` | 15 | Full HR module |
| **Front Office Manager** | `front_office_manager` | 15 | Full front office |
| **Restaurant Manager** | `restaurant_manager` | 8 | Full restaurant |
| **Admin** | `admin` | 43 | System administration |

### Custom Roles:
- Admin can create unlimited custom roles
- Each custom role can have any combination of 43 permissions
- Custom roles can be deleted (built-in roles cannot)

---

## User Roles

### 1. Guest (Website Users)
**Permissions**: 0
**Access**: 
- Public website booking
- View available rooms
- Make reservations
- Manage own bookings via guest portal

**Landing Page**: N/A (no admin portal access)

---

### 2. Receptionist ⭐ NEW
**Permissions**: 8
- bookings.view
- bookings.create
- bookings.edit
- bookings.checkin
- bookings.checkout
- guests.view
- guests.create
- guests.edit
- rooms.view

**Access**:
- Check-in/check-out guests
- Create and edit bookings
- Manage guest information
- View room availability

**Landing Page**: `/admin/front-office`

**Sidebar Navigation**:
```
• Front Office
• Bookings
• Guests
• Rooms
```

---

### 3. Staff
**Permissions**: 5
- bookings.view
- bookings.create
- guests.view
- guests.create
- rooms.view

**Access**:
- View bookings
- Create basic bookings
- View guests
- Create guest profiles
- View room list

**Landing Page**: `/admin/front-office`

---

### 4. HR Manager
**Permissions**: 15
- hr.view
- hr.employees.view
- hr.employees.create
- hr.employees.edit
- hr.attendance.view
- hr.attendance.manage
- hr.leaves.view
- hr.leaves.approve
- hr.shifts.view
- hr.shifts.manage
- hr.payroll.view
- hr.payroll.process
- hr.devices.view ⭐
- hr.devices.manage ⭐
- reports.view

**Access**:
- Full HR dashboard
- Employee management
- Attendance tracking
- Leave management
- Shift scheduling
- Payroll processing
- Fingerprint devices ⭐
- HR reports

**Landing Page**: `/admin/hr`

**Sidebar Navigation**:
```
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

---

### 5. Front Office Manager
**Permissions**: 15
- bookings.view
- bookings.create
- bookings.edit
- bookings.delete
- bookings.checkin
- bookings.checkout
- rooms.view
- rooms.edit
- rooms.availability
- guests.view
- guests.create
- guests.edit
- reports.view
- reports.export
- analytics.view

**Access**:
- Full booking management
- Room management
- Guest management
- Analytics & reports
- Revenue tracking

**Landing Page**: `/admin` (dashboard)

**Sidebar Navigation**:
```
• Dashboard
• Front Office
• Bookings
• Guests
• Rooms
• Analytics
• Reports
```

---

### 6. Restaurant Manager
**Permissions**: 8
- restaurant.view
- restaurant.menu.view
- restaurant.menu.manage
- restaurant.orders.view
- restaurant.orders.manage
- restaurant.tables.view
- restaurant.tables.manage
- reports.view

**Access**:
- Menu management
- Order management
- Table management
- QR code generation
- Restaurant reports

**Landing Page**: `/admin/restaurant-orders`

**Sidebar Navigation**:
```
• Menu
• Tables
• Orders
• QR Codes
• Restaurant Reports
• Restaurant Settings
```

---

### 7. Admin (System Administrator)
**Permissions**: 43 (all permissions)

**Access**:
- User account management
- Role configuration
- Permission management
- Create custom roles
- Assign roles to users
- Create accounts from employees

**Landing Page**: `/admin` → but redirects to `/admin/accounts`

**Sidebar Navigation** (Admin Only):
```
• Accounts
• Role Permissions
```

**Note**: Admin does NOT see HR, Front Office, or Restaurant modules in sidebar. Admin focuses solely on account and role management.

---

## Permissions System

### Total: 43 Permissions

### 1. Bookings Module (6 permissions)
```
bookings.view          - View all bookings
bookings.create        - Create new bookings
bookings.edit          - Edit existing bookings
bookings.delete        - Delete bookings
bookings.checkin       - Check-in guests
bookings.checkout      - Check-out guests
```

### 2. Rooms Module (5 permissions)
```
rooms.view             - View room list
rooms.create           - Create new rooms
rooms.edit             - Edit room details
rooms.delete           - Delete rooms
rooms.availability     - Manage room availability
```

### 3. Guests Module (4 permissions)
```
guests.view            - View guest profiles
guests.create          - Create guest profiles
guests.edit            - Edit guest information
guests.delete          - Delete guest records
```

### 4. HR Module (15 permissions) ⭐ Includes Device Management
```
hr.view                - View HR dashboard
hr.employees.view      - View employee list
hr.employees.create    - Create employees
hr.employees.edit      - Edit employee details
hr.employees.delete    - Delete employees
hr.attendance.view     - View attendance records
hr.attendance.manage   - Manage attendance (edit/add)
hr.leaves.view         - View leave requests
hr.leaves.approve      - Approve/reject leave requests
hr.shifts.view         - View shift schedules
hr.shifts.manage       - Create/edit shift schedules
hr.payroll.view        - View payroll data
hr.payroll.process     - Process payroll payments
hr.devices.view        - View fingerprint devices ⭐ NEW
hr.devices.manage      - Manage fingerprint devices ⭐ NEW
```

### 5. Restaurant Module (8 permissions)
```
restaurant.view        - View restaurant dashboard
restaurant.menu.view   - View menu
restaurant.menu.manage - Create/edit menu items
restaurant.orders.view - View orders
restaurant.orders.manage - Manage orders
restaurant.tables.view - View table layout
restaurant.tables.manage - Manage tables
```

### 6. Reports & Analytics (3 permissions)
```
reports.view           - View reports
reports.export         - Export reports to CSV/PDF
analytics.view         - View analytics dashboard
```

### 7. Admin Module (3 permissions)
```
admin.accounts         - Manage user accounts
admin.settings         - Manage system settings
admin.roles            - Manage roles & permissions
```

---

## Admin Features

### 1. Account Management (`/admin/accounts`)

**Features**:
- View all user accounts
- Create new user accounts
- Assign roles to users
- Edit user information
- Deactivate accounts
- Create accounts from employees

**Create Account from Employee Workflow**:
1. HR creates employee record (with employee ID)
2. Admin goes to "Accounts" page
3. Click "Load Employees" button
4. See list of employees without accounts
5. Click "Create Account" for any employee
6. Select role (receptionist, staff, hr_manager, etc.)
7. System generates password: `FirstnameCapital@123`
8. Account created and linked to employee

**Example**:
```
Employee: John Doe (EMP001)
Generated Password: John@123
Role: receptionist
```

---

### 2. Role Permissions Management (`/admin/role-permissions`)

**Features**:
- View all 7 built-in roles
- View all custom roles
- Create new custom roles
- Edit permissions for any role
- Delete custom roles (built-in roles protected)
- 43 permissions available

**Create Custom Role**:
1. Click "New Role" button
2. Enter role key (e.g., `finance_manager`)
3. Enter display name (e.g., `Finance Manager`)
4. Click "Create Role"
5. Role created with 0 permissions

**Assign Permissions**:
1. Click on role from list
2. Check/uncheck permissions (grouped by module)
3. Click "Save"
4. Permissions updated instantly

**Delete Custom Role**:
1. Hover over custom role
2. Click trash icon 🗑️
3. Confirm deletion
4. Role removed (users with that role need new role)

**Built-in Roles (Cannot Delete)**:
- guest
- receptionist
- staff
- hr_manager
- front_office_manager
- restaurant_manager
- admin

---

### 3. Settings Page (`/admin/settings`)

**5 Tabs Available**:

#### Tab 1: General
- Hotel name
- Tagline
- Address
- Phone number
- Email addresses (general + events)
- Currency (USD, ETB, EUR, GBP)
- Tax rate

#### Tab 2: Hours
- Check-in/check-out times
- Dining hours (breakfast, lunch, dinner, bar)
- Facility hours (pool, gym, spa)

#### Tab 3: Policies
- Cancellation policy
- Minimum stay requirements
- House rules

#### Tab 4: Access
- WiFi network name (SSID)
- WiFi password
- Guest access credentials

#### Tab 5: Facilities
- Add/edit/delete room facilities
- Manage amenity icons
- Used in room creation

---

## Employee Login System

### How It Works:

**1. HR Creates Employee**:
- Go to HR module
- Create employee with:
  - Personal information
  - Employee ID (e.g., EMP001)
  - Department
  - Position
  - Salary
  - Documents

**2. Admin Creates Account**:
- Go to `/admin/accounts`
- Click "Load Employees"
- Find employee without account
- Click "Create Account"
- Select role
- Password auto-generated: `Firstname@123`

**3. Employee Login**:
- Can login with:
  - **Option A**: Email + Password
  - **Option B**: Employee ID + Password
- System checks both methods
- Redirects to appropriate dashboard based on role

**Login Examples**:
```json
// Method 1: Email
{
  "email": "john.doe@bloomaddis.com",
  "password": "John@123"
}

// Method 2: Employee ID
{
  "employee_id": "EMP001",
  "password": "John@123"
}
```

**API Endpoint**: `POST /api/v1/auth/login/`

**Response**:
```json
{
  "access": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "user": {
    "id": 5,
    "name": "John Doe",
    "email": "john.doe@bloomaddis.com",
    "role": "receptionist",
    "employee_id": "EMP001"
  }
}
```

---

## API Endpoints

### Authentication
```
POST   /api/v1/auth/login/                    - Login (email or employee ID)
POST   /api/v1/auth/logout/                   - Logout
POST   /api/v1/auth/refresh/                  - Refresh JWT token
POST   /api/v1/auth/register/                 - Guest registration
```

### Admin - Accounts
```
GET    /api/v1/auth/admin/users/              - List all users
POST   /api/v1/auth/admin/users/              - Create user
GET    /api/v1/auth/admin/users/<id>/         - Get user details
PUT    /api/v1/auth/admin/users/<id>/         - Update user
DELETE /api/v1/auth/admin/users/<id>/         - Delete user
POST   /api/v1/auth/admin/assign-role/<id>/   - Assign role to user

GET    /api/v1/auth/admin/employees-without-account/  - List employees without accounts
POST   /api/v1/auth/admin/create-from-employee/<id>/  - Create account from employee
```

### Admin - Role Permissions
```
GET    /api/v1/auth/admin/role-permissions/           - List all roles
POST   /api/v1/auth/admin/role-permissions/           - Create custom role
GET    /api/v1/auth/admin/role-permissions/<role>/    - Get role details
PUT    /api/v1/auth/admin/role-permissions/<role>/    - Update role permissions
DELETE /api/v1/auth/admin/role-permissions/<role>/    - Delete custom role

GET    /api/v1/auth/admin/available-permissions/      - List all available permissions
```

### Bookings
```
GET    /api/v1/bookings/                     - List bookings
POST   /api/v1/bookings/                     - Create booking
GET    /api/v1/bookings/<id>/                - Get booking details
PUT    /api/v1/bookings/<id>/                - Update booking
DELETE /api/v1/bookings/<id>/                - Cancel booking
POST   /api/v1/bookings/<id>/checkin/        - Check-in guest
POST   /api/v1/bookings/<id>/checkout/       - Check-out guest
```

### Rooms
```
GET    /api/v1/rooms/                        - List available rooms
GET    /api/v1/rooms/<id>/                   - Get room details
POST   /api/v1/rooms/admin/                  - Create room (admin)
PUT    /api/v1/rooms/admin/<id>/             - Update room (admin)
DELETE /api/v1/rooms/admin/<id>/             - Delete room (admin)
```

### Guests
```
GET    /api/v1/guests/                       - List guests
POST   /api/v1/guests/                       - Create guest
GET    /api/v1/guests/<id>/                  - Get guest details
PUT    /api/v1/guests/<id>/                  - Update guest
DELETE /api/v1/guests/<id>/                  - Delete guest
```

### HR - Employees
```
GET    /api/v1/hr/employees/                 - List employees
POST   /api/v1/hr/employees/                 - Create employee
GET    /api/v1/hr/employees/<id>/            - Get employee details
PUT    /api/v1/hr/employees/<id>/            - Update employee
DELETE /api/v1/hr/employees/<id>/            - Delete employee
```

### HR - Attendance
```
GET    /api/v1/hr/attendance/                - List attendance records
POST   /api/v1/hr/attendance/                - Create attendance record
GET    /api/v1/hr/attendance/<id>/           - Get attendance details
PUT    /api/v1/hr/attendance/<id>/           - Update attendance
```

### HR - Devices (Fingerprint)
```
GET    /api/v1/hr/devices/                   - List fingerprint devices
POST   /api/v1/hr/devices/                   - Register device
GET    /api/v1/hr/devices/<id>/              - Get device details
PUT    /api/v1/hr/devices/<id>/              - Update device
DELETE /api/v1/hr/devices/<id>/              - Remove device
POST   /api/v1/hr/devices/<id>/sync/         - Sync device data
```

### Restaurant
```
GET    /api/v1/restaurant/menu/              - List menu items
POST   /api/v1/restaurant/menu/              - Create menu item
GET    /api/v1/restaurant/orders/            - List orders
POST   /api/v1/restaurant/orders/            - Create order
GET    /api/v1/restaurant/tables/            - List tables
POST   /api/v1/restaurant/tables/            - Create table
```

---

## Frontend Pages

### Public Pages
- `/` - Home page
- `/rooms` - Room listing
- `/room/:id` - Room details
- `/about` - About hotel
- `/contact` - Contact page
- `/restaurant` - Restaurant page
- `/login` - Guest login
- `/register` - Guest registration

### Guest Portal
- `/guest/dashboard` - Guest dashboard
- `/guest/bookings` - My bookings
- `/guest/profile` - Profile settings

### Admin Portal
- `/admin/login` - Admin/staff login

#### Admin Module (Admin Role Only)
- `/admin/accounts` - User account management
- `/admin/role-permissions` - Role & permission configuration

#### Front Office Module
- `/admin` - Dashboard (overview)
- `/admin/front-office` - Front office operations
- `/admin/bookings` - Booking management
- `/admin/guests` - Guest management
- `/admin/rooms` - Room management
- `/admin/analytics` - Analytics dashboard
- `/admin/reports` - Reports

#### HR Module
- `/admin/hr` - HR dashboard
- `/admin/hr-employees` - Employee management
- `/admin/hr-attendance` - Attendance tracking
- `/admin/hr-monitor` - Live attendance monitor
- `/admin/hr-devices` - Fingerprint devices
- `/admin/hr-leaves` - Leave management
- `/admin/hr-reports` - HR reports
- `/admin/hr-shifts` - Shift scheduling
- `/admin/hr-payroll` - Payroll processing

#### Restaurant Module
- `/admin/restaurant-menu` - Menu management
- `/admin/restaurant-tables` - Table management
- `/admin/restaurant-orders` - Order management
- `/admin/restaurant-qrcodes` - QR code generation
- `/admin/restaurant-reports` - Restaurant reports
- `/admin/restaurant-settings` - Restaurant settings

#### Settings
- `/admin/settings` - Hotel settings (admin only)

---

## Testing & Deployment

### Development Testing

**1. Apply Migrations**:
```bash
cd backend
python manage.py migrate
```

**2. Initialize Role Permissions**:
```bash
python manage.py init_role_permissions
```

**3. Create Demo Staff Accounts**:
```bash
python manage.py create_demo_staff
```

**4. Test Role Management**:
```bash
python test_role_management.py
```

**5. Test Employee Login**:
```bash
python test_employee_login.py
```

**6. Start Development Servers**:
```bash
# Terminal 1: Backend
cd backend
python manage.py runserver

# Terminal 2: Frontend
npm run dev
```

### Production Deployment

See detailed deployment guides:
- `deploy/DEPLOYMENT_GUIDE.md` - General deployment
- `deploy/CPANEL_DEPLOYMENT.md` - cPanel specific

**Key Steps**:
1. Set production environment variables
2. Collect static files
3. Run migrations
4. Initialize permissions
5. Create superuser
6. Configure web server (Nginx/Apache)
7. Setup SSL certificate
8. Configure firewall

---

## Summary

✅ **7 Built-in Roles** (guest, receptionist, staff, hr_manager, front_office_manager, restaurant_manager, admin)
✅ **43 Permissions** across 7 modules
✅ **Custom Role Creation** with flexible permissions
✅ **Employee Login** via email or employee ID
✅ **Account Management** with employee linking
✅ **Fingerprint Device Permissions** for HR
✅ **Role-Based Sidebar** (admin sees only accounts & role config)
✅ **Complete API** with JWT authentication
✅ **Comprehensive Testing** scripts included
✅ **Production Ready** with deployment guides

---

## Related Documentation Files

1. `ROLE_MANAGEMENT_COMPLETE.md` - Complete role system guide
2. `QUICK_START_ROLE_MANAGEMENT.md` - Quick start for roles
3. `RECEPTIONIST_ROLE_ADDED.md` - Receptionist role details
4. `EMPLOYEE_LOGIN_SUMMARY.md` - Employee login guide
5. `ADMIN_SIDEBAR_GUIDE.md` - Visual sidebar guide
6. `ROLE_PERMISSIONS_SUMMARY.md` - Permission reference
7. `IMPLEMENTATION_SUMMARY.txt` - Visual implementation summary

---

**System Status**: ✅ Complete & Production Ready
**Last Updated**: 2024
**Version**: 1.0.0
