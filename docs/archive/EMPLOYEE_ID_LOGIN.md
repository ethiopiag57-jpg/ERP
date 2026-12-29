# Employee ID Login & Auto-Password System

## 🎯 New Features

### 1. ✅ Staff Login with Employee ID
Staff can now login using their **Employee ID** instead of email.

### 2. ✅ Auto-Generated Default Password
When HR creates an employee, the system automatically:
- Creates a user account
- Generates password: **FirstnameCapital@123**
- Links account to employee
- Logs the credentials

### 3. ✅ Telegram ID in Registration
HR can add Telegram Chat ID when creating employee.

---

## 🔐 Password Format

**Pattern:** `FirstnameCapital@123`

**Examples:**
- Employee: **John Doe** → Password: `John@123`
- Employee: **sarah wilson** → Password: `Sarah@123`
- Employee: **MICHAEL BROWN** → Password: `Michael@123`
- Employee: **አበበ ከበደ** → Password: `አበበ@123`

**Rules:**
- Takes first name from full name
- Capitalizes first letter
- Adds `@123` at the end

---

## 🚀 How It Works

### For HR Officers

#### When Creating Employee:

1. **Fill Employee Form** (in HR system)
   ```
   - Name: John Doe
   - Email: john@example.com
   - Employee ID: EMP001
   - Department: Front Office
   - Position: Receptionist
   - Phone: +251911234567
   - Telegram Chat ID: 123456789 (optional)
   - ... other fields
   ```

2. **Submit Form**
   - System creates Employee record
   - System **automatically** creates User account
   - Password generated: `John@123`
   - User account linked to employee

3. **Check Console Logs**
   ```
   [INFO] Auto-created user account for John Doe (ID: EMP001)
   [INFO] Default password: John@123
   ```

4. **Give Credentials to Employee**
   ```
   Employee ID: EMP001
   Password: John@123
   ```

#### Via API:
```bash
curl -X POST http://localhost:8000/api/v1/hr/employees/ \
  -H "Authorization: Bearer HR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "employee_id": "EMP001",
    "phone": "+251911234567",
    "department": 1,
    "position": 1,
    "hire_date": "2026-07-18",
    "basic_salary": "8000.00",
    "telegram_chat_id": "123456789",
    "gender": "male",
    "status": "active",
    "role": "staff"
  }'

# Response includes employee data
# Check server logs for: "Default password: John@123"
```

---

### For Staff

#### Login with Employee ID:

**Option 1: Web Interface**
```
1. Go to: http://localhost:3000/login
2. Instead of email, use Employee ID: EMP001
3. Password: John@123
4. Click Login
```

**Option 2: API**
```bash
curl -X POST http://localhost:8000/api/v1/accounts/login/ \
  -H "Content-Type: application/json" \
  -d '{
    "employee_id": "EMP001",
    "password": "John@123"
  }'

# Response:
{
  "access": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "user": {
    "id": 5,
    "email": "john@example.com",
    "name": "John Doe",
    "role": "guest"
  }
}
```

#### Login with Email (Still Works):
```bash
curl -X POST http://localhost:8000/api/v1/accounts/login/ \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "John@123"
  }'
```

---

## 📋 Complete Workflow

### Step 1: HR Creates Employee

**HR Dashboard** → **Employees** → **Add New Employee**

Fill form:
```
Name: Sarah Wilson
Email: sarah@example.com
Employee ID: EMP002
Department: Front Office
Position: Supervisor
Phone: +251911234568
Telegram Chat ID: 987654321
Basic Salary: 12000.00 ETB
Hire Date: 2026-07-18
Gender: Female
Status: Active
Role: Supervisor
```

**Submit** → System creates:
1. ✅ Employee record
2. ✅ User account (automatic)
3. ✅ Default password: `Sarah@123`

### Step 2: HR Gives Credentials to Employee

HR tells Sarah:
```
Your login credentials:
- Employee ID: EMP002
- Password: Sarah@123

You can login at: https://yourhotel.com/login

Please change your password after first login.
```

### Step 3: Employee Logs In

Sarah opens website → Login page

Enters:
- **Employee ID:** EMP002
- **Password:** Sarah@123

Clicks Login → Redirected to Staff Dashboard ✅

### Step 4: Employee Changes Password (Recommended)

Dashboard → Profile → Change Password

Enters:
- **Current Password:** Sarah@123
- **New Password:** MySecurePassword123!
- **Confirm:** MySecurePassword123!

**Save** → Password changed ✅

---

## 🔄 Login Methods Comparison

| Method | Input 1 | Input 2 | Use Case |
|--------|---------|---------|----------|
| **Employee ID** | EMP001 | John@123 | ✅ Recommended for staff |
| **Email** | john@example.com | John@123 | ✅ Also works |

Both methods work! Employee ID is simpler for staff.

---

## 🧪 Testing

### Test 1: Create Employee and Auto-Account

```bash
# 1. Create employee as HR
curl -X POST http://localhost:8000/api/v1/hr/employees/ \
  -H "Authorization: Bearer HR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Employee",
    "email": "test@example.com",
    "employee_id": "TEST001",
    "department": 1,
    "position": 1,
    "phone": "+251911111111",
    "hire_date": "2026-07-18",
    "basic_salary": "5000.00",
    "gender": "male",
    "status": "active",
    "role": "staff"
  }'

# 2. Check server logs for password
# Should show: "Default password: Test@123"

# 3. Login with employee ID
curl -X POST http://localhost:8000/api/v1/accounts/login/ \
  -H "Content-Type: application/json" \
  -d '{
    "employee_id": "TEST001",
    "password": "Test@123"
  }'

# Should return JWT token ✅
```

### Test 2: Existing Demo Accounts

Demo accounts already created don't have auto-generated passwords.

**Re-create demo accounts:**
```bash
cd backend
python manage.py create_demo_staff --delete

# Now all demo accounts have:
# John Doe → Employee ID: EMP001, Password: John@123
# Sarah Wilson → Employee ID: EMP002, Password: Sarah@123
# etc.
```

**Login test:**
```bash
curl -X POST http://localhost:8000/api/v1/accounts/login/ \
  -H "Content-Type: application/json" \
  -d '{"employee_id": "EMP001", "password": "John@123"}'
```

---

## 📱 Telegram Integration

When creating employee, HR can add Telegram Chat ID:

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "employee_id": "EMP001",
  // ... other fields ...
  "telegram_chat_id": "123456789"
}
```

Employee will receive Telegram notifications for:
- Leave approvals/rejections
- Shift assignments
- Payslip availability
- Late arrival alerts
- etc.

---

## 🐛 Troubleshooting

### Can't Login with Employee ID

**Problem:** "Invalid employee ID or password"

**Check:**
1. ✅ Employee ID is exact (case-sensitive): `EMP001` not `emp001`
2. ✅ Password format correct: `John@123` (first letter capital)
3. ✅ Employee has linked user account
4. ✅ Employee status is 'active'

**Verify:**
```bash
python manage.py shell

>>> from hr.models import Employee
>>> emp = Employee.objects.get(employee_id='EMP001')
>>> print(f"Has user: {emp.user is not None}")
>>> print(f"Status: {emp.status}")
```

### Default Password Not Working

**Problem:** Password `John@123` doesn't work

**Solutions:**
1. Check server logs for actual generated password
2. Verify employee name is "John Doe" (first name is John)
3. Try email login instead
4. Reset password via Django admin

### Employee Has No User Account

**Problem:** Employee created but no user account

**Solution:**
```bash
python manage.py shell

>>> from hr.models import Employee
>>> from accounts.models import User
>>> emp = Employee.objects.get(employee_id='EMP001')
>>> 
>>> # Manually create user
>>> first_name = emp.name.split()[0]
>>> password = f"{first_name.capitalize()}@123"
>>> 
>>> user = User.objects.create(
...     email=emp.email,
...     name=emp.name,
...     phone=emp.phone,
...     role='guest'
... )
>>> user.set_password(password)
>>> user.save()
>>> 
>>> emp.user = user
>>> emp.save()
>>> 
>>> print(f"Created user with password: {password}")
```

---

## 🔐 Security Notes

### Default Password Security

**⚠️ Important:**
- Default passwords are **temporary**
- Employees should **change password** after first login
- Passwords logged in server logs (HR can see)
- Use HTTPS in production

**Best Practices:**
1. ✅ Tell employees to change password immediately
2. ✅ Use strong new passwords
3. ✅ Don't share passwords
4. ✅ Enable Telegram 2FA (coming soon)

### Password Requirements

**Current:** Any password accepted

**Recommended Settings:**
```python
# In settings.py
AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator', 'OPTIONS': {'min_length': 8}},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]
```

---

## 📊 Summary

**What Changed:**
- ✅ Employee ID login added
- ✅ Auto-password generation (FirstnameCapital@123)
- ✅ Telegram ID in employee form
- ✅ Auto-create user accounts when HR registers employee
- ✅ Log credentials for HR reference

**Benefits:**
- 🚀 Faster employee onboarding
- 🔐 Consistent password format
- 📱 Telegram integration ready
- 💼 Simpler for staff (remember ID, not email)
- 📋 Less manual work for HR

**Workflow:**
1. HR creates employee → Account auto-created
2. HR gives Employee ID + Password to staff
3. Staff logs in with Employee ID
4. Staff changes password (recommended)
5. Staff uses system normally ✅

---

## 🎯 Next Steps

### For HR Officers
1. ✅ Create employees normally
2. ✅ Check logs for passwords
3. ✅ Give credentials to staff
4. ✅ Add Telegram IDs (optional)

### For Staff
1. ✅ Receive credentials from HR
2. ✅ Login with Employee ID
3. ✅ Change password
4. ✅ Add Telegram ID in profile
5. ✅ Start using dashboard

### For Administrators
1. ✅ Enable HTTPS in production
2. ✅ Set up password validators
3. ✅ Monitor login attempts
4. ✅ Regular password resets
5. ✅ Set up Telegram bot

---

**Status:** ✅ **IMPLEMENTED**  
**Version:** 1.0  
**Date:** July 18, 2026  
**Feature:** Employee ID Login + Auto-Password System
