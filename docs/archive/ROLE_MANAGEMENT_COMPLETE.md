# Role Management System - Complete Implementation

## ✅ What's Been Added

### 1. **Create New Custom Roles**
Admins can now create custom roles beyond the 6 built-in roles.

**Built-in Roles (cannot be deleted):**
- guest
- staff
- hr_manager
- front_office_manager
- restaurant_manager
- admin

**Custom Roles:**
- Admin can create unlimited custom roles
- Each custom role has a unique key (lowercase_with_underscores)
- Each custom role has a display name (shown in UI)
- Custom roles can be deleted (built-in roles cannot)

### 2. **Manage Role Permissions**
- Edit permissions for any role (built-in or custom)
- 43 total permissions available (added 2 fingerprint device permissions)
- Permissions grouped by module:
  - Bookings (6)
  - Rooms (5)
  - Guests (4)
  - HR (15) - **includes device permissions**
  - Restaurant (8)
  - Reports & Analytics (3)
  - Admin (3)

### 3. **Fingerprint Device Permissions**
Added 2 new permissions for managing fingerprint devices:
- `hr.devices.view` - View Fingerprint Devices
- `hr.devices.manage` - Manage Fingerprint Devices

---

## 🔧 Backend Changes

### File: `backend/accounts/role_views.py`

#### Added Permissions:
```python
'hr.devices.view': 'View Fingerprint Devices',
'hr.devices.manage': 'Manage Fingerprint Devices',
```

#### POST /api/v1/auth/admin/role-permissions/
**Create new custom role**

Request:
```json
{
  "role": "finance_manager",
  "role_display": "Finance Manager",
  "permissions": []
}
```

Response:
```json
{
  "detail": "Role \"Finance Manager\" created successfully.",
  "role": "finance_manager",
  "role_display": "Finance Manager",
  "permissions": [],
  "permission_count": 0
}
```

Validation:
- Role key must be lowercase letters and underscores only
- Role key must be unique
- Display name is required
- Permissions must be valid (from AVAILABLE_PERMISSIONS)

#### DELETE /api/v1/auth/admin/role-permissions/<role>/
**Delete custom role**

Response:
```json
{
  "detail": "Role \"Finance Manager\" deleted successfully."
}
```

Protection:
- Cannot delete built-in roles (guest, staff, hr_manager, front_office_manager, restaurant_manager, admin)
- Returns 400 error if attempting to delete built-in role

---

## 🎨 Frontend Changes

### File: `src/api/index.ts`

#### New Functions:

```typescript
// Create a new custom role
export function createRole(
  role: string,
  role_display: string,
  permissions: string[]
): Promise<{
  detail: string;
  role: string;
  role_display: string;
  permissions: string[];
  permission_count: number;
}>

// Delete a custom role
export function deleteRole(role: string): Promise<{
  detail: string;
}>
```

### File: `src/pages/admin/AdminRolePermissions.tsx`

#### New Features:

1. **"New Role" Button**
   - Opens modal to create custom role
   - Located in header next to Refresh button

2. **Create Role Modal**
   - Input: Role Key (validates: lowercase + underscores only)
   - Input: Display Name (shown in UI)
   - Auto-validates input format
   - Creates role with 0 permissions initially

3. **Delete Role Button**
   - Trash icon appears on hover for custom roles
   - Confirmation dialog before deletion
   - Built-in roles show no delete button

4. **Updated UI**
   - Shows all roles (built-in + custom)
   - Click role to edit permissions
   - Save permissions for any role
   - Custom roles marked with delete icon

---

## 📋 Permissions Reference

### All 43 Available Permissions:

#### Bookings Module (6)
- `bookings.view` - View Bookings
- `bookings.create` - Create Bookings
- `bookings.edit` - Edit Bookings
- `bookings.delete` - Delete Bookings
- `bookings.checkin` - Check-in Guests
- `bookings.checkout` - Check-out Guests

#### Rooms Module (5)
- `rooms.view` - View Rooms
- `rooms.create` - Create Rooms
- `rooms.edit` - Edit Rooms
- `rooms.delete` - Delete Rooms
- `rooms.availability` - Manage Availability

#### Guests Module (4)
- `guests.view` - View Guests
- `guests.create` - Create Guests
- `guests.edit` - Edit Guests
- `guests.delete` - Delete Guests

#### HR Module (15) ⭐ NEW: Device Permissions
- `hr.view` - View HR Dashboard
- `hr.employees.view` - View Employees
- `hr.employees.create` - Create Employees
- `hr.employees.edit` - Edit Employees
- `hr.employees.delete` - Delete Employees
- `hr.attendance.view` - View Attendance
- `hr.attendance.manage` - Manage Attendance
- `hr.leaves.view` - View Leave Requests
- `hr.leaves.approve` - Approve Leave Requests
- `hr.shifts.view` - View Shifts
- `hr.shifts.manage` - Manage Shifts
- `hr.payroll.view` - View Payroll
- `hr.payroll.process` - Process Payroll
- **`hr.devices.view`** - View Fingerprint Devices ⭐ NEW
- **`hr.devices.manage`** - Manage Fingerprint Devices ⭐ NEW

#### Restaurant Module (8)
- `restaurant.view` - View Restaurant Dashboard
- `restaurant.menu.view` - View Menu
- `restaurant.menu.manage` - Manage Menu
- `restaurant.orders.view` - View Orders
- `restaurant.orders.manage` - Manage Orders
- `restaurant.tables.view` - View Tables
- `restaurant.tables.manage` - Manage Tables

#### Reports & Analytics (3)
- `reports.view` - View Reports
- `reports.export` - Export Reports
- `analytics.view` - View Analytics

#### Admin Module (3)
- `admin.accounts` - Manage User Accounts
- `admin.settings` - Manage System Settings
- `admin.roles` - Manage Roles & Permissions

---

## 🎯 Use Cases

### Example 1: Create Finance Manager Role

**Scenario:** You need a Finance Manager role that can view reports and payroll.

**Steps:**
1. Login as admin
2. Go to `/admin/role-permissions`
3. Click "New Role" button
4. Enter:
   - Role Key: `finance_manager`
   - Display Name: `Finance Manager`
5. Click "Create Role"
6. Select new "Finance Manager" role from list
7. Check permissions:
   - ✓ View Reports
   - ✓ Export Reports
   - ✓ View Payroll
   - ✓ View HR Dashboard
8. Click "Save"

### Example 2: Security Manager Role

**Scenario:** Create role for security staff who can view fingerprint devices and attendance.

**Steps:**
1. Create role:
   - Key: `security_manager`
   - Display: `Security Manager`
2. Assign permissions:
   - ✓ View Fingerprint Devices
   - ✓ View Attendance
   - ✓ View HR Dashboard

### Example 3: Receptionist Plus Role

**Scenario:** Enhanced receptionist with additional permissions.

**Steps:**
1. Create role:
   - Key: `receptionist_plus`
   - Display: `Senior Receptionist`
2. Assign permissions:
   - ✓ View Bookings
   - ✓ Create Bookings
   - ✓ Edit Bookings
   - ✓ Check-in Guests
   - ✓ Check-out Guests
   - ✓ View Guests
   - ✓ Create Guests
   - ✓ View Rooms

---

## 🧪 Testing Instructions

### Test 1: Create Custom Role
```bash
# Start backend and frontend
cd backend && python manage.py runserver
cd .. && npm run dev

# Login as admin
# Navigate to: http://localhost:5173/admin/role-permissions
# Click "New Role"
# Enter:
#   Role Key: test_manager
#   Display Name: Test Manager
# Click "Create Role"
# Expected: ✅ Success message, role appears in list
```

### Test 2: Assign Permissions to Custom Role
```bash
# Click on "Test Manager" role
# Check some permissions
# Click "Save"
# Expected: ✅ Permissions saved, count updated
```

### Test 3: Delete Custom Role
```bash
# Hover over "Test Manager" role
# Click trash icon
# Confirm deletion
# Expected: ✅ Role removed from list
```

### Test 4: Try to Delete Built-in Role
```bash
# Hover over "admin" role
# Expected: ❌ No delete button shown

# Try API call: DELETE /api/v1/auth/admin/role-permissions/admin/
# Expected: ❌ Error "Cannot delete built-in roles"
```

### Test 5: Fingerprint Device Permissions
```bash
# Create custom role
# Assign:
#   ✓ hr.devices.view
#   ✓ hr.devices.manage
# Save
# Expected: ✅ Permissions saved with device access
```

---

## 🔒 Security & Validation

### Role Key Validation:
- Must be lowercase
- Can only contain letters and underscores
- Must be unique across all roles
- Cannot be empty
- Example: `finance_manager` ✅
- Example: `Finance Manager` ❌ (uppercase)
- Example: `finance-manager` ❌ (hyphen not allowed)

### Built-in Role Protection:
- Cannot delete: guest, staff, hr_manager, front_office_manager, restaurant_manager, admin
- Can modify permissions for built-in roles
- Backend validates on deletion attempts

### Permission Validation:
- All permissions must exist in AVAILABLE_PERMISSIONS
- Invalid permissions rejected by API
- Frontend only shows valid permissions

---

## 📊 Admin Workflow

```
┌─────────────────────────────────────────┐
│ Admin logs in                           │
│ Goes to /admin/role-permissions         │
└─────────────────┬───────────────────────┘
                  │
                  ▼
    ┌─────────────────────────────┐
    │ Option 1: Create New Role   │
    └─────────────┬───────────────┘
                  │
                  ▼
    ┌─────────────────────────────┐
    │ Fill in role details        │
    │ - Role Key                  │
    │ - Display Name              │
    └─────────────┬───────────────┘
                  │
                  ▼
    ┌─────────────────────────────┐
    │ Click "Create Role"         │
    └─────────────┬───────────────┘
                  │
                  ▼
    ┌─────────────────────────────┐
    │ Option 2: Edit Permissions  │
    └─────────────┬───────────────┘
                  │
                  ▼
    ┌─────────────────────────────┐
    │ Click role from list        │
    └─────────────┬───────────────┘
                  │
                  ▼
    ┌─────────────────────────────┐
    │ Check/uncheck permissions   │
    │ Grouped by module:          │
    │ - Bookings                  │
    │ - Rooms                     │
    │ - Guests                    │
    │ - HR (incl. devices) ⭐     │
    │ - Restaurant                │
    │ - Reports                   │
    │ - Admin                     │
    └─────────────┬───────────────┘
                  │
                  ▼
    ┌─────────────────────────────┐
    │ Click "Save"                │
    └─────────────┬───────────────┘
                  │
                  ▼
    ┌─────────────────────────────┐
    │ Option 3: Delete Custom Role│
    └─────────────┬───────────────┘
                  │
                  ▼
    ┌─────────────────────────────┐
    │ Hover over custom role      │
    │ Click trash icon            │
    │ Confirm deletion            │
    └─────────────────────────────┘
```

---

## 📂 Files Modified

### Backend:
- `backend/accounts/role_views.py`
  - Added POST method to RolePermissionsListView (create role)
  - Added DELETE method to RolePermissionDetailView (delete role)
  - Added 2 fingerprint device permissions
  - Added validation for role creation
  - Added protection for built-in roles

### Frontend:
- `src/api/index.ts`
  - Added `createRole()` function
  - Added `deleteRole()` function

- `src/pages/admin/AdminRolePermissions.tsx`
  - Added "New Role" button
  - Added create role modal
  - Added delete role functionality
  - Added role key validation
  - Added trash icon for custom roles
  - Updated state management

---

## ✅ Summary of New Capabilities

1. ✅ **Create unlimited custom roles** beyond the 6 built-in roles
2. ✅ **Assign permissions** to any role (built-in or custom)
3. ✅ **Delete custom roles** (with protection for built-in roles)
4. ✅ **Fingerprint device permissions** added (view & manage)
5. ✅ **Role key validation** (lowercase + underscores)
6. ✅ **Visual indicators** (delete icon for custom roles only)
7. ✅ **Full CRUD operations** for custom roles
8. ✅ **43 total permissions** available for assignment
9. ✅ **Admin-only access** to role management
10. ✅ **Real-time updates** - changes reflect immediately

---

**Status**: ✅ Complete - Admin can create roles, set permissions, manage device access, and configure all role settings!
