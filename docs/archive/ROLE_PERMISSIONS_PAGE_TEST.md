# Role Permissions Page - Testing Guide

**URL**: `http://localhost:5173/admin/role-permissions`

---

## 📋 Page Verification Checklist

### Page Load
- [ ] Page loads without errors
- [ ] Header shows "Role Permissions"
- [ ] "New Role" button visible
- [ ] "Refresh" button visible
- [ ] Left sidebar shows roles list

### Roles Display
- [ ] Guest role visible
- [ ] Receptionist role visible
- [ ] Staff role visible
- [ ] HR Manager role visible
- [ ] Front Office Manager role visible
- [ ] Restaurant Manager role visible
- [ ] Administrator role visible
- [ ] Each role shows permission count (e.g., "35 permissions")

### Default Selection
- [ ] No role pre-selected on load
- [ ] Message: "Select a role to configure permissions"
- [ ] Shield icon displayed

---

## 🔍 Testing Instructions

### Test 1: Select HR Manager Role
1. Click on "HR Manager" in the left sidebar
2. **Verify**:
   - ✅ Right panel shows "HR Manager Permissions"
   - ✅ Shows "35 of 64 selected"
   - ✅ Permissions grouped by module appear
   - ✅ HR permissions are checked (training, performance, etc.)
   - ✅ Non-HR permissions are unchecked
   - ✅ "Save" button visible

### Test 2: View Permission Groups
1. With HR Manager selected, scroll through permissions
2. **Verify these groups**:
   - ✅ Bookings Module (4-6 permissions)
   - ✅ Rooms Module (5 permissions)
   - ✅ Guests Module (4 permissions)
   - ✅ HR Module (36+ permissions)
   - ✅ Restaurant Module (6 permissions)
   - ✅ Reports Module (2-3 permissions)
   - ✅ Analytics Module (1 permission)
   - ✅ Admin Module (3 permissions)

### Test 3: Check HR Permissions
1. In HR Module section, verify these are checked:
   - ✅ hr.view
   - ✅ hr.employees.view
   - ✅ hr.employees.create
   - ✅ hr.employees.edit
   - ✅ hr.attendance.view
   - ✅ hr.attendance.manage
   - ✅ hr.leaves.view
   - ✅ hr.leaves.approve
   - ✅ hr.shifts.view
   - ✅ hr.shifts.manage
   - ✅ hr.payroll.view
   - ✅ hr.payroll.process
   - ✅ hr.devices.view
   - ✅ hr.devices.manage
   - ✅ hr.training.view
   - ✅ hr.training.create
   - ✅ hr.training.edit
   - ✅ hr.training.delete
   - ✅ hr.training.track
   - ✅ hr.performance.view
   - ✅ hr.performance.create
   - ✅ hr.performance.edit
   - ✅ hr.performance.delete
   - ✅ hr.performance.submit
   - ✅ hr.onboarding.view
   - ✅ hr.onboarding.create
   - ✅ hr.onboarding.edit
   - ✅ hr.onboarding.delete
   - ✅ hr.onboarding.track
   - ✅ hr.documents.view
   - ✅ hr.documents.upload
   - ✅ hr.documents.delete
   - ✅ hr.documents.download
   - ✅ hr.analytics.view
   - ✅ reports.view

### Test 4: Toggle Permission
1. Find "bookings.view" (should be unchecked)
2. Click the checkbox to check it
3. **Verify**:
   - ✅ Checkbox is now checked
   - ✅ Permission count increased from 35 to 36
   - ✅ "Save" button is still visible

### Test 5: Uncheck Then Recheck
1. Uncheck "hr.training.view"
2. **Verify**:
   - ✅ Checkbox is unchecked
   - ✅ Permission count decreased to 34
3. Click it again to check
4. **Verify**:
   - ✅ Checkbox is checked
   - ✅ Permission count back to 35

### Test 6: Save Permissions
1. Make a test change (e.g., check/uncheck one permission)
2. Click "Save" button
3. **Verify**:
   - ✅ Button shows "Saving..." briefly
   - ✅ No errors appear
   - ✅ Permission persisted (refresh page and reselect role - change is still there)

### Test 7: Select Admin Role
1. Click "Administrator" in left sidebar
2. **Verify**:
   - ✅ Shows "64 of 64 selected"
   - ✅ All permissions are checked
   - ✅ All modules visible

### Test 8: Select Receptionist Role
1. Click "Receptionist" in left sidebar
2. **Verify**:
   - ✅ Shows "9 of 64 selected"
   - ✅ Only front office permissions checked:
     - bookings.view, bookings.create, bookings.edit
     - bookings.checkin, bookings.checkout
     - guests.view, guests.create, guests.edit
     - rooms.view
   - ✅ All HR permissions are unchecked

### Test 9: Refresh Data
1. Click "Refresh" button
2. **Verify**:
   - ✅ Sync icon spins briefly
   - ✅ Role list reloads
   - ✅ All roles still present with correct counts

### Test 10: Create New Role (Optional)
1. Click "New Role" button
2. **Modal appears with**:
   - ✅ Role Key input (lowercase validation)
   - ✅ Role Display Name input
   - ✅ Initial permissions selector (optional)
3. Enter:
   - Role Key: "test_role"
   - Display Name: "Test Role"
4. Click "Create"
5. **Verify**:
   - ✅ Success message appears
   - ✅ New role appears in list with 0 permissions
   - ✅ Can select and edit permissions

---

## 🧪 Expected Data Structure

### API Response Format

**GET /api/v1/auth/admin/role-permissions/**
```json
{
  "roles": [
    {
      "role": "hr_manager",
      "role_display": "HR Manager",
      "permissions": [
        "hr.view",
        "hr.employees.view",
        ...
      ],
      "permission_count": 35
    },
    ...
  ],
  "available_permissions": {
    "hr.training.view": "View Training Programs",
    ...
  }
}
```

**GET /api/v1/auth/admin/available-permissions/**
```json
{
  "permissions": {
    "hr.training.view": "View Training Programs",
    ...
  },
  "grouped": {
    "hr": [
      { "key": "hr.training.view", "label": "View Training Programs" },
      ...
    ],
    ...
  }
}
```

---

## ✅ Successful Test Indicators

- Page loads quickly (<2 seconds)
- All roles display with correct permission counts
- Permissions grouped by module
- Toggle actions work instantly
- Save completes successfully
- Changes persist on page refresh
- No console errors
- No API errors

---

## ❌ Troubleshooting

### "Select a role to configure permissions" Always Shows
- **Issue**: Page loaded but no roles visible
- **Solution**: 
  - Check backend is running (port 8000)
  - Check API response in browser console
  - Verify auth token is valid

### Permission Count Shows 0
- **Issue**: Role has no permissions
- **Solution**:
  - Click "New Role" to create
  - Or check it's not a custom empty role
  - Run `python manage.py init_role_permissions`

### Save Button Doesn't Work
- **Issue**: Clicking Save does nothing
- **Solution**:
  - Check browser console for errors
  - Verify auth token in localStorage
  - Check backend API response
  - Ensure role is selected

### Permissions Don't Match What We Added
- **Issue**: New permissions missing
- **Solution**:
  - Run backend: `python manage.py init_role_permissions`
  - Clear browser cache
  - Refresh page (Ctrl+Shift+R)
  - Restart both servers

---

## 📊 Performance Expectations

| Action | Expected Time |
|--------|---------------|
| Page load | < 2 seconds |
| Role selection | Instant |
| Permission toggle | < 100ms |
| Save permissions | 1-2 seconds |
| Page refresh | < 2 seconds |

---

## 🔐 Security Verification

- [ ] Only admins can access page
- [ ] Non-admin users get "Access Restricted" message
- [ ] Auth token required for API calls
- [ ] Can only modify roles, not users
- [ ] Built-in roles cannot be deleted
- [ ] Custom roles can be deleted with confirmation

---

## 📝 Final Verification

**Before marking as complete, verify**:

- ✅ All 7 roles display with correct permission counts
- ✅ HR Manager shows 35 permissions
- ✅ Administrator shows 64 permissions
- ✅ All 20 new HR permissions are in the list
- ✅ Permissions can be toggled
- ✅ Changes can be saved
- ✅ Page is responsive
- ✅ No console errors
- ✅ API responses are correct

---

**Status**: Ready for testing

**Test Date**: [Your date here]

**Tester**: [Your name]

**Result**: ✅ PASSED / ❌ FAILED

**Notes**: 

