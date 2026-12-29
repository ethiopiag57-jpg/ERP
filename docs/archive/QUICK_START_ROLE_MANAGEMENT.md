# Quick Start: Role Management System

## 🚀 What You Can Do Now

### 1. Create Custom Roles
Go to `/admin/role-permissions` → Click **"New Role"**

**Example Roles You Can Create:**
- `finance_manager` - Finance Manager
- `security_manager` - Security Manager  
- `maintenance_manager` - Maintenance Manager
- `receptionist_plus` - Senior Receptionist
- `operations_manager` - Operations Manager

### 2. Assign Permissions
Click any role → Check permissions → Click **"Save"**

**43 Permissions Available:**
- Bookings (6): view, create, edit, delete, checkin, checkout
- Rooms (5): view, create, edit, delete, availability
- Guests (4): view, create, edit, delete
- **HR (15): includes device view/manage** ⭐
- Restaurant (8): menu, orders, tables management
- Reports (3): view, export, analytics
- Admin (3): accounts, settings, roles

### 3. Delete Custom Roles
Hover over custom role → Click trash icon → Confirm

---

## 💡 Quick Examples

### Example 1: Finance Manager
```
Role Key: finance_manager
Display: Finance Manager
Permissions:
  ✓ reports.view
  ✓ reports.export
  ✓ analytics.view
  ✓ hr.payroll.view
  ✓ bookings.view
```

### Example 2: Security Manager (with Device Access)
```
Role Key: security_manager
Display: Security Manager
Permissions:
  ✓ hr.devices.view ⭐
  ✓ hr.devices.manage ⭐
  ✓ hr.attendance.view
  ✓ hr.view
```

### Example 3: Senior Receptionist
```
Role Key: receptionist_plus
Display: Senior Receptionist
Permissions:
  ✓ bookings.view
  ✓ bookings.create
  ✓ bookings.edit
  ✓ bookings.checkin
  ✓ bookings.checkout
  ✓ guests.view
  ✓ guests.create
  ✓ guests.edit
  ✓ rooms.view
```

---

## 🧪 Test It Out

### Quick Test (5 minutes):

1. **Start servers:**
   ```bash
   # Terminal 1: Backend
   cd backend
   python manage.py runserver

   # Terminal 2: Frontend
   npm run dev
   ```

2. **Login as admin:**
   - Go to: http://localhost:5173/admin/login
   - Login with admin credentials

3. **Create a role:**
   - Navigate to: /admin/role-permissions
   - Click "New Role"
   - Enter:
     - Role Key: `test_manager`
     - Display Name: `Test Manager`
   - Click "Create Role"
   - ✅ You should see success message

4. **Assign permissions:**
   - Click on "Test Manager" from list
   - Check a few permissions (e.g., View Reports, View Bookings)
   - Click "Save"
   - ✅ Permissions saved

5. **Delete the role:**
   - Hover over "Test Manager"
   - Click trash icon 🗑️
   - Confirm
   - ✅ Role deleted

### Run Automated Test:
```bash
cd backend
python test_role_management.py
```

---

## 📋 Admin Checklist

- [ ] Can create new custom roles
- [ ] Can assign permissions to roles
- [ ] Can save permission changes
- [ ] Can view all 43 permissions
- [ ] Can see device permissions (hr.devices.view, hr.devices.manage)
- [ ] Can delete custom roles
- [ ] Cannot delete built-in roles (protected)
- [ ] Custom roles show delete icon on hover
- [ ] Built-in roles have no delete icon

---

## 🎯 Use Cases

### Scenario 1: New Department
**Need:** Create role for new Finance department

**Steps:**
1. Create role: `finance_manager`
2. Assign: reports, analytics, payroll permissions
3. Create user account
4. Assign `finance_manager` role to user
5. User can now access financial reports

### Scenario 2: Enhanced Security
**Need:** Security staff needs device access

**Steps:**
1. Create role: `security_manager`
2. Assign: device view, device manage, attendance permissions
3. Assign role to security staff
4. Staff can monitor fingerprint devices

### Scenario 3: Senior Staff
**Need:** Receptionist with more permissions

**Steps:**
1. Create role: `receptionist_plus`
2. Assign: extended booking and guest permissions
3. Assign to senior receptionist
4. Can handle complex operations

---

## 🔐 Security Notes

**Protected Built-in Roles:**
- `guest` - Website users
- `staff` - Basic employees
- `hr_manager` - HR department
- `front_office_manager` - Front office operations
- `restaurant_manager` - Restaurant operations
- `admin` - System administrators

**These CANNOT be deleted** (but permissions can be modified)

**Custom roles CAN be deleted** if no longer needed

---

## 📞 Need Help?

**Common Issues:**

1. **"Cannot create role"**
   - Check role key format (lowercase + underscores only)
   - Ensure role key is unique

2. **"Cannot delete role"**
   - Built-in roles are protected
   - Only custom roles can be deleted

3. **"Permission not saving"**
   - Ensure you click "Save" button
   - Check network connection

**See full documentation:** `ROLE_MANAGEMENT_COMPLETE.md`

---

## ✅ Summary

- ✓ Admin can create unlimited custom roles
- ✓ 43 permissions available (including device management)
- ✓ Full CRUD for custom roles
- ✓ Built-in roles protected
- ✓ Real-time updates
- ✓ Easy to use interface

**You're ready to manage roles!** 🎉
