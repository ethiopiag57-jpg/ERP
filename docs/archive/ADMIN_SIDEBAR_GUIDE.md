# Admin Sidebar Navigation Guide

## 🎯 What Changed

The admin sidebar has been **completely restructured** to show different sections based on user role.

---

## 👑 Admin Role - Account Management Only

### What Admin Users See:
```
┌─────────────────────────────┐
│  BLOOM ADDIS HOTEL          │
│  Admin Portal               │
├─────────────────────────────┤
│  👤 Admin Name              │
│     admin                   │
├─────────────────────────────┤
│  ACCOUNT MANAGEMENT         │ ← Section Header
│                             │
│  👥 Accounts                │ ← Create users, manage accounts
│  🛡️  Role Permissions       │ ← Configure role permissions
│                             │
└─────────────────────────────┘
```

### What Admin Users DON'T See:
- ❌ Dashboard
- ❌ Front Office
- ❌ Bookings
- ❌ Guests
- ❌ Rooms
- ❌ Analytics
- ❌ Reports
- ❌ Staff
- ❌ Settings
- ❌ HR Module (all pages)
- ❌ Restaurant Module (all pages)

### Admin Purpose:
- **Create user accounts** from employees
- **Assign roles** to users (staff, hr_manager, front_office_manager, restaurant_manager, admin)
- **Configure permissions** for each role
- **Manage role access** to different modules

---

## 👔 Front Office Manager - Hotel Operations

### What Front Office Manager Sees:
```
┌─────────────────────────────┐
│  BLOOM ADDIS HOTEL          │
│  Admin Portal               │
├─────────────────────────────┤
│  👤 Manager Name            │
│     front_office_manager    │
├─────────────────────────────┤
│  HOTEL OPERATIONS           │ ← Section Header
│                             │
│  📊 Dashboard               │
│  🏨 Front Office            │
│  📅 Bookings                │
│  👥 Guests                  │
│  🛏️  Rooms                  │
│  📈 Analytics               │
│  📄 Reports                 │
│                             │
└─────────────────────────────┘
```

---

## 👥 HR Manager - Human Resources

### What HR Manager Sees:
```
┌─────────────────────────────┐
│  BLOOM ADDIS HOTEL          │
│  Admin Portal               │
├─────────────────────────────┤
│  👤 HR Manager Name         │
│     hr_manager              │
├─────────────────────────────┤
│  HOTEL OPERATIONS           │
│                             │
│  📊 Dashboard               │
│                             │
├─────────────────────────────┤
│  HUMAN RESOURCES            │ ← Section Header
│                             │
│  👥 HR Dashboard            │
│  👤 Employees               │
│  📅 Attendance              │
│  🖥️  Live Monitor           │
│  🔒 Fingerprint             │
│  📅 Leave                   │
│  📄 HR Reports              │
│  ⏰ Shifts                  │
│  💰 Payroll                 │
│                             │
└─────────────────────────────┘
```

---

## 🍽️ Restaurant Manager - Restaurant Operations

### What Restaurant Manager Sees:
```
┌─────────────────────────────┐
│  BLOOM ADDIS HOTEL          │
│  Admin Portal               │
├─────────────────────────────┤
│  👤 Restaurant Manager      │
│     restaurant_manager      │
├─────────────────────────────┤
│  RESTAURANT                 │ ← Section Header
│                             │
│  🍴 Menu                    │
│  🪑 Tables                  │
│  🛒 Orders                  │
│  🔲 QR Codes                │
│  📊 R. Reports              │
│  ⚙️  R. Settings            │
│                             │
└─────────────────────────────┘
```

---

## 👤 Staff - Limited Access

### What Staff Members See:
```
┌─────────────────────────────┐
│  BLOOM ADDIS HOTEL          │
│  Admin Portal               │
├─────────────────────────────┤
│  👤 Staff Name              │
│     staff                   │
├─────────────────────────────┤
│  HOTEL OPERATIONS           │
│                             │
│  🏨 Front Office            │
│  📅 Bookings                │
│  👥 Guests                  │
│                             │
└─────────────────────────────┘
```

---

## 🔐 Access Control Logic

### Code Implementation:
```typescript
// In AdminDashboard.tsx
const navItems = ALL_NAV.filter(item => canAccess(currentAdmin.role, item.page));

// Special filtering for admin role
const filteredNavItems = currentAdmin.role === 'admin'
  ? navItems.filter(item => ['accounts', 'role-permissions'].includes(item.page))
  : navItems;
```

### Dynamic Section Label:
```typescript
// In AdminSidebar component
const hotelSectionLabel = hotelItems.some(item => ['accounts', 'role-permissions'].includes(item.page))
  ? 'Account Management'  // For admin users
  : 'Hotel Operations';   // For other roles
```

---

## 📋 Navigation Routes

### Admin Role Routes:
- `/admin/accounts` - User account management
- `/admin/role-permissions` - Role permission configuration

### Front Office Manager Routes:
- `/admin` - Dashboard
- `/admin/front-office` - Front office operations
- `/admin/bookings` - Booking management
- `/admin/guests` - Guest management
- `/admin/rooms` - Room management
- `/admin/analytics` - Analytics dashboard
- `/admin/reports` - Reports

### HR Manager Routes:
- `/admin` - Dashboard
- `/admin/hr` - HR Dashboard
- `/admin/hr-employees` - Employee management
- `/admin/hr-attendance` - Attendance tracking
- `/admin/hr-monitor` - Live monitoring
- `/admin/hr-devices` - Fingerprint devices
- `/admin/hr-leaves` - Leave management
- `/admin/hr-reports` - HR reports
- `/admin/hr-shifts` - Shift scheduling
- `/admin/hr-payroll` - Payroll processing

### Restaurant Manager Routes:
- `/admin/restaurant-menu` - Menu management
- `/admin/restaurant-tables` - Table management
- `/admin/restaurant-orders` - Order management
- `/admin/restaurant-qrcodes` - QR code generation
- `/admin/restaurant-reports` - Restaurant reports
- `/admin/restaurant-settings` - Restaurant settings

### Staff Routes:
- `/admin/front-office` - Front office (limited view)
- `/admin/bookings` - Bookings (limited view)
- `/admin/guests` - Guests (limited view)

---

## ✅ Benefits

1. **Clear Separation**: Admin manages accounts, managers run operations
2. **No Confusion**: Each role sees only relevant sections
3. **Security**: Admin cannot accidentally access operational data
4. **Focused Interface**: Clean, minimal sidebar for each role
5. **Scalable**: Easy to add more roles and permissions

---

## 🧪 Testing the Changes

### Test Admin User:
1. Login with admin credentials
2. **Expected**: Only "Accounts" and "Role Permissions" in sidebar
3. Navigate to `/admin/role-permissions`
4. Configure permissions for other roles

### Test Front Office Manager:
1. Login with front_office_manager credentials
2. **Expected**: Dashboard + Front Office sections
3. **Should NOT see**: HR or Restaurant modules

### Test HR Manager:
1. Login with hr_manager credentials
2. **Expected**: Dashboard + HR sections
3. **Should NOT see**: Restaurant or detailed front office modules

### Test Restaurant Manager:
1. Login with restaurant_manager credentials
2. **Expected**: Restaurant sections only
3. **Should NOT see**: HR or Front Office modules

---

**Status**: ✅ Complete - Sidebar filtering implemented successfully
