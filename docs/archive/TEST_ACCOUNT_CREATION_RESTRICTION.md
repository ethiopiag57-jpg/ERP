# Test Guide: Account Creation Restriction

## Quick Test (5 minutes)

### Setup
1. Ensure backend is running: `python manage.py runserver` (port 8000)
2. Ensure frontend is running: `npm run dev` (port 5173)
3. Open browser: `http://localhost:5173/admin/accounts`

---

## Test 1: Admin Role ✅

### Login
- Email: `admin@addisbloom.com`
- Role: `admin`

### Expected Behavior
```
BUTTON STATE:
  - "New Account" button: BLUE & ACTIVE ✅
  - "Load Employees" button: BLUE & ACTIVE ✅

ACTIONS:
  - Click "New Account" → Modal opens ✅
  - Fill form & submit → Account created ✅
  - Click "Load Employees" → Employee list loads ✅
  - Click "Create Account" on employee → Account created ✅
```

### Visual Check
- [ ] New Account button has accent color (blue)
- [ ] Load Employees button has blue background
- [ ] Both buttons are clickable/interactive
- [ ] No lock icon on buttons

---

## Test 2: HR Manager Role ✅

### Login
- Email: `hr@addisbloom.com`
- Role: `hr_manager`

### Expected Behavior
```
BUTTON STATE:
  - "New Account" button: BLUE & ACTIVE ✅
  - "Load Employees" button: BLUE & ACTIVE ✅

ACTIONS:
  - Click "New Account" → Modal opens ✅
  - Fill form & submit → Account created ✅
  - Click "Load Employees" → Employee list loads ✅
  - Click "Create Account" on employee → Account created ✅
```

### Visual Check
- [ ] New Account button has accent color (blue)
- [ ] Load Employees button has blue background
- [ ] Both buttons are clickable/interactive
- [ ] No lock icon on buttons

---

## Test 3: Receptionist Role ❌

### Login
- Create temp receptionist account OR use existing
- Role: `receptionist`

### Expected Behavior
```
BUTTON STATE:
  - "New Account" button: GRAY & DISABLED ❌
  - "Load Employees" button: GRAY & DISABLED ❌

ACTIONS:
  - Try click "New Account" → No action (button disabled) ❌
  - Try click "Load Employees" → No action (button disabled) ❌
  - Both show lock icon 🔒 ❌
```

### Visual Check
- [ ] New Account button is grayed out
- [ ] Load Employees button is grayed out
- [ ] Both buttons have lock icon 🔒
- [ ] Both buttons are not clickable
- [ ] Buttons show `cursor-not-allowed` on hover

---

## Test 4: Staff Role ❌

### Login
- Create temp staff account OR use existing
- Role: `staff`

### Expected Behavior
```
Same as Receptionist Test 3
```

---

## Test 5: Permission Denied Alert

### Action
If you somehow bypass UI and try to create an account as non-admin/hr_manager:

### Expected Result
```
Alert Box:
  "❌ Permission Denied

   Only Administrators and HR Managers can create system accounts."
```

---

## Test 6: Modal Form (Admin/HR Manager Only)

### Action
1. Login as Admin or HR Manager
2. Click "New Account" button
3. Fill in form:
   - Name: "Test User"
   - Email: "test@example.com"
   - Role: "Staff"
   - Portal: "Admin"
   - Password: "Test123!"
4. Click "Create"

### Expected Result
- ✅ Account appears in table
- ✅ Success notification (if implemented)
- ✅ Modal closes
- ✅ Refresh shows new account persisted

---

## Test 7: Employee Account Creation (Admin/HR Manager Only)

### Action
1. Login as Admin or HR Manager
2. Click "Load Employees" button
3. See list of employees without accounts
4. Click "Create Account" on an employee

### Expected Result
- ✅ Confirmation dialog appears
- ✅ Account created with auto-generated password
- ✅ Employee removed from list
- ✅ Success message shows password (save securely!)

---

## Verification Checklist

| Test | Admin | HR Manager | Receptionist | Staff |
|------|-------|-----------|--------------|-------|
| New Account button visible | ✅ | ✅ | ❌ | ❌ |
| New Account button active | ✅ | ✅ | ❌ | ❌ |
| Load Employees button visible | ✅ | ✅ | ❌ | ❌ |
| Load Employees button active | ✅ | ✅ | ❌ | ❌ |
| Can create account | ✅ | ✅ | ❌ | ❌ |
| Can create from employee | ✅ | ✅ | ❌ | ❌ |
| Permission alert triggers | — | — | ✅ | ✅ |

---

## Browser Console Check

Open browser DevTools → Console and verify:

```javascript
// Should show current admin info
console.log('Current Admin:', { 
  name: 'Admin Addis', 
  role: 'admin' 
})

// Test role check logic
const canCreate = ['admin', 'hr_manager'].includes('admin'); 
// Should return: true
```

---

## Network Tab Check

When creating an account, verify API call:

```
POST /api/v1/auth/admin/users/
Headers: 
  Authorization: Bearer [token]
  Content-Type: application/json
Body: {
  name: "Test User",
  email: "test@example.com",
  role: "receptionist",
  password: "Test123!"
}
Response: 201 Created
```

---

## Notes

- Tests assume default seed accounts are present
- If using different test accounts, adjust login credentials
- Browsers may cache styles - clear cache if buttons don't look right
- Hot reload should refresh automatically when code changes
