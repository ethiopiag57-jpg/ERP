# Role-Based Permission System Summary

## ✅ Completed Tasks

### 1. **Backend: RolePermission Model**
- Created `RolePermission` model in `backend/accounts/models.py`
- Stores permissions as JSON array for each role
- 41 granular permissions defined across all modules

### 2. **Backend: Management Command**
- Created `python manage.py init_role_permissions` command
- Initializes default permissions for all 6 roles:
  - **guest**: 0 permissions (website users only)
  - **staff**: 5 permissions (basic front office)
  - **hr_manager**: 13 permissions (full HR module)
  - **front_office_manager**: 15 permissions (full front office)
  - **restaurant_manager**: 8 permissions (full restaurant)
  - **admin**: 41 permissions (everything)

### 3. **Backend: API Endpoints**
Created 3 admin-only API endpoints in `backend/accounts/role_views.py`:
- `GET /api/v1/auth/admin/role-permissions/` - List all roles with permissions
- `GET/PUT /api/v1/auth/admin/role-permissions/<role>/` - Get/Update specific role
- `GET /api/v1/auth/admin/available-permissions/` - Get all available permissions

### 4. **Frontend: AdminRolePermissions Page**
Created `src/pages/admin/AdminRolePermissions.tsx`:
- Lists all 6 roles in sidebar
- Click role to edit permissions
- Checkboxes for all 41 permissions grouped by module
- Save button updates role permissions via API

### 5. **Frontend: Admin Sidebar Filtering**
Updated `src/pages/admin/AdminDashboard.tsx`:
- **Admin role now only sees**:
  - "Accounts" section
  - "Role Permissions" section
- **HR, Front Office, Restaurant modules hidden from admin sidebar**
- Other roles (hr_manager, front_office_manager, etc.) see their respective modules
- Dynamic section label: "Account Management" for admin, "Hotel Operations" for others

### 6. **Frontend: Routing & Permissions**
Updated `src/components/PrivateRoute.tsx`:
- Added `role-permissions` page to ROLE_PERMISSIONS
- Only admin role can access `/admin/role-permissions`

---

## 📝 Permission Categories (41 Total)

### Bookings (6)
- view, create, edit, delete, checkin, checkout

### Rooms (5)
- view, create, edit, delete, availability

### Guests (4)
- view, create, edit, delete

### HR (13)
- view dashboard
- employees: view, create, edit, delete
- attendance: view, manage
- leaves: view, approve
- shifts: view, manage
- payroll: view, process

### Restaurant (8)
- view dashboard
- menu: view, manage
- orders: view, manage
- tables: view, manage

### Reports & Analytics (3)
- reports: view, export
- analytics: view

### Admin (3)
- accounts, settings, roles

---

## 🔐 Role Hierarchy

### Admin
- **Access**: User account management & role configuration ONLY
- **Sidebar**: Accounts + Role Permissions
- **Cannot see**: HR, Front Office, Restaurant modules
- **Purpose**: Manage users, assign roles, configure permissions

### HR Manager
- **Access**: Full HR module
- **Sidebar**: HR Dashboard, Employees, Attendance, Shifts, Payroll, etc.
- **Purpose**: Manage employees and HR operations

### Front Office Manager
- **Access**: Full front office operations
- **Sidebar**: Dashboard, Front Office, Bookings, Guests, Rooms, Analytics, Reports
- **Purpose**: Manage hotel operations

### Restaurant Manager
- **Access**: Full restaurant operations
- **Sidebar**: Menu, Tables, Orders, QR Codes, Reports
- **Purpose**: Manage restaurant

### Staff
- **Access**: Limited front office access
- **Sidebar**: Front Office, Bookings, Guests (view only)
- **Purpose**: Check-in/check-out, basic bookings

### Guest
- **Access**: Website bookings only
- **No admin portal access**

---

## 🚀 Usage

### Initialize Permissions (First Time)
```bash
cd backend
python manage.py init_role_permissions
```

### Access Role Permissions Page
1. Login as **admin** user
2. Navigate to `/admin/role-permissions`
3. Click on any role in sidebar
4. Check/uncheck permissions
5. Click "Save" button

### Admin Sidebar Navigation
- Admin users see ONLY:
  - **Accounts** (create users, assign roles)
  - **Role Permissions** (configure what each role can do)

### Manager Sidebar Navigation
- HR Manager sees: HR module pages
- Front Office Manager sees: Front Office module pages
- Restaurant Manager sees: Restaurant module pages

---

## 📂 Files Modified

### Backend
- `backend/accounts/models.py` - RolePermission model
- `backend/accounts/role_views.py` - API endpoints
- `backend/accounts/urls.py` - URL routing
- `backend/accounts/management/commands/init_role_permissions.py` - Initialize command

### Frontend
- `src/pages/admin/AdminDashboard.tsx` - Sidebar filtering + route
- `src/pages/admin/AdminRolePermissions.tsx` - New page
- `src/components/PrivateRoute.tsx` - Permission checks
- `src/api/index.ts` - API functions

---

## ✅ Testing

### Test Admin Sidebar
1. Login as admin user
2. Check sidebar shows ONLY: Accounts + Role Permissions
3. Verify HR, Front Office, Restaurant sections are hidden

### Test Role Configuration
1. Navigate to `/admin/role-permissions`
2. Click "staff" role
3. Add/remove permissions
4. Click "Save"
5. Verify success message

### Test Permission Enforcement
1. Create user with "staff" role
2. Login as that user
3. Verify they can only access pages allowed by staff permissions

---

**Status**: ✅ Complete - Admin sidebar now only shows account management sections
