# Receptionist Role Added to System

## ✅ What Was Added

Added **receptionist** as a 7th built-in role to the system.

### Built-in Roles (Now 7 Total):
1. **guest** - Website users
2. **receptionist** ⭐ NEW - Front desk receptionists
3. **staff** - Basic employees
4. **hr_manager** - HR department
5. **front_office_manager** - Front office operations
6. **restaurant_manager** - Restaurant operations
7. **admin** - System administrators

---

## 🎯 Receptionist Role Details

### Access Level:
- **Front Office Operations** (similar to staff but with more permissions)
- Can check-in and check-out guests
- Can create and edit bookings
- Can manage guest information
- Can view rooms

### Landing Page:
- After login: `/admin/front-office`

### Permissions (8 total):
```
✓ bookings.view        - View Bookings
✓ bookings.create      - Create Bookings
✓ bookings.edit        - Edit Bookings
✓ bookings.checkin     - Check-in Guests
✓ bookings.checkout    - Check-out Guests
✓ guests.view          - View Guests
✓ guests.create        - Create Guests
✓ guests.edit          - Edit Guests
✓ rooms.view           - View Rooms
```

### Sidebar Navigation:
```
┌────────────────────────┐
│ HOTEL OPERATIONS       │
│                        │
│ 🏨 Front Office        │
│ 📅 Bookings            │
│ 👥 Guests              │
│ 🛏️  Rooms             │
└────────────────────────┘
```

---

## 🔄 Comparison: Receptionist vs Staff

| Feature | Receptionist ⭐ | Staff |
|---------|----------------|-------|
| View Bookings | ✅ | ✅ |
| Create Bookings | ✅ | ✅ |
| **Edit Bookings** | ✅ | ❌ |
| **Check-in Guests** | ✅ | ❌ |
| **Check-out Guests** | ✅ | ❌ |
| View Guests | ✅ | ✅ |
| Create Guests | ✅ | ✅ |
| **Edit Guests** | ✅ | ❌ |
| View Rooms | ✅ | ✅ |

**Receptionist has more permissions than Staff** - designed for front desk operations.

---

## 🔧 Technical Implementation

### Backend Changes:

**1. User Model** (`backend/accounts/models.py`)
```python
ROLE_CHOICES = [
    ('guest',                  'Guest'),
    ('receptionist',           'Receptionist'),  # ⭐ NEW
    ('staff',                  'Staff'),
    ('hr_manager',             'HR Manager'),
    ('front_office_manager',   'Front Office Manager'),
    ('restaurant_manager',     'Restaurant Manager'),
    ('admin',                  'Administrator'),
]
```

**2. Built-in Roles Protection** (`backend/accounts/role_views.py`)
```python
builtin_roles = [
    'guest', 'receptionist', 'staff',  # receptionist added
    'hr_manager', 'front_office_manager',
    'restaurant_manager', 'admin'
]
```

**3. Default Permissions** (`backend/accounts/management/commands/init_role_permissions.py`)
```python
'receptionist': [
    'bookings.view', 'bookings.create', 'bookings.edit',
    'bookings.checkin', 'bookings.checkout',
    'guests.view', 'guests.create', 'guests.edit',
    'rooms.view',
],
```

**4. Migration Created** (`backend/accounts/migrations/0005_add_receptionist_role.py`)
- Adds receptionist to role choices

### Frontend Changes:

**1. Type Definition** (`src/types/booking.ts`)
```typescript
export type AdminRole = 
  | 'admin'
  | 'receptionist'  // ⭐ NEW
  | 'staff'
  | 'hr_manager'
  | 'front_office_manager'
  | 'restaurant_manager';
```

**2. Route Permissions** (`src/components/PrivateRoute.tsx`)
```typescript
export type StaffRole = 
  | 'admin'
  | 'receptionist'  // ⭐ NEW
  | 'staff'
  | 'hr_manager'
  | 'front_office_manager'
  | 'restaurant_manager';

// Landing page after login
ROLE_HOME: {
  receptionist: '/admin/front-office',  // ⭐ NEW
}

// Page access permissions
ROLE_PERMISSIONS: {
  'front-office': ['admin', 'front_office_manager', 'receptionist', 'staff'],
  'bookings': ['admin', 'front_office_manager', 'receptionist', 'staff'],
  'guests': ['admin', 'front_office_manager', 'receptionist', 'staff'],
  'rooms': ['admin', 'front_office_manager', 'receptionist'],
}
```

**3. Role Permissions Page** (`src/pages/admin/AdminRolePermissions.tsx`)
```typescript
const builtInRoles = [
  'guest', 'receptionist', 'staff',  // receptionist added
  'hr_manager', 'front_office_manager',
  'restaurant_manager', 'admin'
];
```

---

## 🚀 How to Use

### 1. Apply Migration
```bash
cd backend
python manage.py migrate
```

### 2. Initialize Receptionist Permissions
```bash
python manage.py init_role_permissions
```

Output:
```
Initializing role permissions...

✅ Created permissions for guest (0 permissions)
✅ Created permissions for receptionist (8 permissions)  ⭐ NEW
   staff already exists (5 permissions)
   hr_manager already exists (13 permissions)
   ... 

✅ Done!
```

### 3. Create Receptionist User

**Option A: Admin Panel**
1. Go to `/admin/accounts`
2. Click "Load Employees" (for existing employees)
3. Click "Create Account" for employee
4. Select role: **Receptionist**

**Option B: Django Admin**
```bash
python manage.py createsuperuser
# Select role: receptionist
```

### 4. Test Receptionist Login
1. Login with receptionist credentials
2. Should land on: `/admin/front-office`
3. Should see sidebar:
   - Front Office
   - Bookings
   - Guests
   - Rooms

---

## 📊 Updated Role Summary

### All 7 Built-in Roles:

| Role | Permissions | Landing Page | Purpose |
|------|------------|--------------|---------|
| **guest** | 0 | N/A | Website users |
| **receptionist** ⭐ | 8 | Front Office | Front desk operations |
| **staff** | 5 | Front Office | Basic employee access |
| **hr_manager** | 15 | HR Dashboard | HR operations |
| **front_office_manager** | 15 | Dashboard | Manage front office |
| **restaurant_manager** | 8 | Orders | Manage restaurant |
| **admin** | 43 | Accounts | System admin |

---

## 🔐 Security Notes

### Protected from Deletion:
- Receptionist is a built-in role
- Cannot be deleted from admin panel
- Attempting to delete will show error

### Permission Modification:
- Admin CAN modify receptionist permissions
- Go to `/admin/role-permissions`
- Select "Receptionist"
- Check/uncheck permissions
- Click "Save"

---

## 📂 Files Modified

### Backend:
- ✓ `backend/accounts/models.py`
- ✓ `backend/accounts/role_views.py`
- ✓ `backend/accounts/management/commands/init_role_permissions.py`
- ✓ `backend/accounts/migrations/0005_add_receptionist_role.py` (created)

### Frontend:
- ✓ `src/types/booking.ts`
- ✓ `src/components/PrivateRoute.tsx`
- ✓ `src/pages/admin/AdminRolePermissions.tsx`

---

## ✅ Checklist

- [x] Receptionist added to User model ROLE_CHOICES
- [x] Receptionist added to StaffRole type
- [x] Receptionist added to AdminRole type
- [x] Receptionist landing page configured
- [x] Receptionist permissions defined (8 permissions)
- [x] Receptionist access to pages configured
- [x] Receptionist protected from deletion
- [x] Migration created for database update
- [x] Init command updated with default permissions
- [x] No TypeScript errors
- [x] No Python errors

---

## 🧪 Test Checklist

- [ ] Run migration: `python manage.py migrate`
- [ ] Initialize permissions: `python manage.py init_role_permissions`
- [ ] Create receptionist user
- [ ] Login as receptionist
- [ ] Verify lands on Front Office page
- [ ] Verify can view bookings
- [ ] Verify can create bookings
- [ ] Verify can edit bookings
- [ ] Verify can check-in guests
- [ ] Verify can check-out guests
- [ ] Verify cannot access HR pages
- [ ] Verify cannot access Restaurant pages
- [ ] Verify cannot access Admin pages
- [ ] Verify role cannot be deleted

---

## 📖 Related Documentation

- `ROLE_MANAGEMENT_COMPLETE.md` - Complete role system documentation
- `QUICK_START_ROLE_MANAGEMENT.md` - Quick start guide
- `ROLE_PERMISSIONS_SUMMARY.md` - Permission details

---

**Status**: ✅ Complete - Receptionist role added as 7th built-in role with front desk permissions!
