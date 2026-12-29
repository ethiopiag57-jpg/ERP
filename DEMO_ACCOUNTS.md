# Demo Staff Accounts

## 📋 Available Demo Accounts

All demo accounts have been created with sample data including:
- ✅ Employee profile with role
- ✅ 30 days of attendance records
- ✅ Shift assignments for next 14 days
- ✅ Leave requests (approved and pending)
- ✅ Payslips for last month
- ✅ Allowances (housing, transport, meals)

---

## 👥 Demo Staff Accounts

### 1. John Doe - Staff Member (Receptionist)
```
📧 Email: john.staff@bloomaddis.com
🔑 Password: demo123
👤 Role: staff
🆔 Employee ID: EMP001
🏢 Department: Front Office
💼 Position: Receptionist
💰 Basic Salary: 8,000 ETB
📅 Hire Date: January 15, 2023
```

**Sample Data:**
- Attendance: ~25 days present in last month
- Shifts: Morning/Evening rotation
- Leaves: 1 approved (5 days), 1 pending (7 days)
- Payslip: Available for last month

---

### 2. Sarah Wilson - Supervisor (Front Desk Supervisor)
```
📧 Email: sarah.supervisor@bloomaddis.com
🔑 Password: demo123
👤 Role: supervisor
🆔 Employee ID: EMP002
🏢 Department: Front Office
💼 Position: Front Desk Supervisor
💰 Basic Salary: 12,000 ETB
📅 Hire Date: June 1, 2022
```

**Sample Data:**
- Attendance: ~26 days present in last month
- Shifts: All shifts supervision
- Leaves: 1 approved (5 days), may have pending
- Payslip: Available for last month

---

### 3. Michael Brown - Manager (Front Office Manager)
```
📧 Email: michael.manager@bloomaddis.com
🔑 Password: demo123
👤 Role: manager
🆔 Employee ID: EMP003
🏢 Department: Front Office
💼 Position: Front Office Manager
💰 Basic Salary: 18,000 ETB
📅 Hire Date: January 1, 2021
```

**Sample Data:**
- Attendance: ~27 days present in last month
- Shifts: Day shifts primarily
- Leaves: 1 approved (5 days), may have pending
- Payslip: Available for last month

---

### 4. Emily Johnson - Staff Member (Housekeeper)
```
📧 Email: emily.staff@bloomaddis.com
🔑 Password: demo123
👤 Role: staff
🆔 Employee ID: EMP004
🏢 Department: Housekeeping
💼 Position: Housekeeper
💰 Basic Salary: 6,000 ETB
📅 Hire Date: September 1, 2023
```

**Sample Data:**
- Attendance: ~24 days present in last month
- Shifts: Morning shift primarily
- Leaves: 1 approved (5 days), may have pending
- Payslip: Available for last month

---

## 🚀 Quick Start Guide

### Login to System

**Option 1: Via Web Interface**
1. Open browser: `http://localhost:3000/login`
2. Enter email (e.g., `john.staff@bloomaddis.com`)
3. Enter password: `demo123`
4. Click Login
5. Navigate to `/hr/staff/dashboard`

**Option 2: Via API**
```bash
# Login
curl -X POST http://localhost:8000/api/v1/accounts/login/ \
  -H "Content-Type: application/json" \
  -d '{"email": "john.staff@bloomaddis.com", "password": "demo123"}'

# Response:
{
  "access": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "user": {
    "id": 1,
    "email": "john.staff@bloomaddis.com",
    "name": "John Doe",
    "role": "guest"
  }
}

# Use the access token for API calls
curl -X GET http://localhost:8000/api/v1/hr/staff/dashboard/ \
  -H "Authorization: Bearer eyJ0eXAiOiJKV1QiLCJhbGc..."
```

---

## 📊 What You'll See

### Staff Dashboard Features

**Overview Tab:**
- 📅 **Attendance Summary** - Present (20+), Late (2-3), Absent (1-2), On Leave (0-1)
- 🏖️ **Leave Balance** - Annual Leave (16/21 remaining), Sick Leave (10/10)
- 💰 **Latest Payslip** - Gross, Net, Tax breakdown
- ⏳ **Pending Leaves** - Upcoming vacation requests
- 🕒 **Upcoming Shifts** - Next 14 days schedule

**Sample Numbers (John Doe):**
- Present: ~20 days
- Late: ~2 days
- Absent: ~1 day
- Total Hours: ~168 hours
- Overtime: ~8 hours
- Net Salary: ~8,500 ETB (after tax)

---

## 🧪 Testing Scenarios

### Scenario 1: View Dashboard
```
1. Login as: john.staff@bloomaddis.com / demo123
2. Navigate to: /hr/staff/dashboard
3. Verify: All cards show data
4. Check: Attendance numbers are reasonable
5. Verify: Leave balance shows remaining days
```

### Scenario 2: Request Leave
```bash
# Login first to get token
TOKEN="your_access_token_here"

# Request leave
curl -X POST http://localhost:8000/api/v1/hr/staff/leaves/ \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "leave_type": 1,
    "start_date": "2026-08-15",
    "end_date": "2026-08-20",
    "days": 6,
    "reason": "Family vacation"
  }'
```

### Scenario 3: Get Leave Recommendations
```bash
curl -X GET "http://localhost:8000/api/v1/hr/staff/leave-recommendations/?leave_type_id=1&days=5" \
  -H "Authorization: Bearer $TOKEN"

# Response includes:
# - can_request: true/false
# - remaining_days: 16
# - recommendations: [helpful tips]
```

### Scenario 4: View Shifts
```bash
curl -X GET "http://localhost:8000/api/v1/hr/staff/shifts/?start_date=2026-07-18&end_date=2026-08-01" \
  -H "Authorization: Bearer $TOKEN"
```

### Scenario 5: View Payslips
```bash
curl -X GET http://localhost:8000/api/v1/hr/staff/payslips/ \
  -H "Authorization: Bearer $TOKEN"
```

### Scenario 6: Update Profile
```bash
curl -X PATCH http://localhost:8000/api/v1/hr/staff/profile/ \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "+251923456789",
    "telegram_chat_id": "123456789"
  }'
```

---

## 🎯 Role Comparison

| Feature | Staff | Supervisor | Manager | HR Officer |
|---------|-------|------------|---------|------------|
| View own data | ✅ | ✅ | ✅ | ✅ |
| Request leave | ✅ | ✅ | ✅ | ✅ |
| View own shifts | ✅ | ✅ | ✅ | ✅ |
| View own payslips | ✅ | ✅ | ✅ | ✅ |
| Update own profile | ✅ | ✅ | ✅ | ✅ |
| View team data | ❌ | 🔜 | 🔜 | ✅ |
| Approve leaves | ❌ | 🔜 | 🔜 | ✅ |
| Manage shifts | ❌ | 🔜 | 🔜 | ✅ |
| Process payroll | ❌ | ❌ | ❌ | ✅ |

*🔜 = Planned for future implementation*

---

## 🔄 Recreate Demo Data

If you need to recreate demo data:

```bash
# Delete existing demo data and create fresh
cd backend
python manage.py create_demo_staff --delete

# Or just create if not exists
python manage.py create_demo_staff
```

---

## 📱 Telegram Integration Testing

### Enable Telegram Notifications

1. **Get Your Chat ID:**
   - Open Telegram
   - Search for `@userinfobot`
   - Send any message
   - Copy the Chat ID (e.g., `123456789`)

2. **Update Profile:**
   ```bash
   curl -X PATCH http://localhost:8000/api/v1/hr/staff/profile/ \
     -H "Authorization: Bearer $TOKEN" \
     -H "Content-Type: application/json" \
     -d '{"telegram_chat_id": "123456789"}'
   ```

3. **Test Notification:**
   ```bash
   # In Django shell
   python manage.py shell
   
   >>> from hr.models import Employee
   >>> from hr.telegram_integration import telegram_notifier
   >>> emp = Employee.objects.get(email='john.staff@bloomaddis.com')
   >>> telegram_notifier.send_message(emp.telegram_chat_id, "<b>Test!</b> 🎉")
   ```

---

## 🐛 Troubleshooting

### "Cannot login"
- ✅ Check email is exact (case-sensitive)
- ✅ Password is: `demo123`
- ✅ Demo accounts were created successfully
- ✅ Server is running

### "Dashboard shows empty data"
- ✅ You're logged in with demo account
- ✅ Demo data was created (run create_demo_staff)
- ✅ User is linked to Employee record
- ✅ Employee status is 'active'

### "403 Forbidden on API"
- ✅ JWT token is valid
- ✅ Authorization header format: `Bearer <token>`
- ✅ Token hasn't expired (refresh if needed)

### "No attendance/leave data"
- ✅ Run: `python manage.py create_demo_staff`
- ✅ Check database has records
- ✅ Verify employee ID matches

---

## 💡 Tips for Demo

### For Presentations
1. **Login as John Doe** - Best for showing staff features
2. **Show dashboard** - All cards have data
3. **Demo leave request** - Use recommendations API
4. **Show Telegram** - If bot is configured

### For Testing
1. **Use different roles** - Compare staff vs supervisor
2. **Test all endpoints** - Verify security
3. **Try edge cases** - Insufficient leave balance
4. **Monitor logs** - Check for errors

### For Development
1. **Extend data** - Add more attendance records
2. **Test edge cases** - Create conflicting shifts
3. **Verify permissions** - Staff can't see others' data
4. **Test notifications** - If Telegram configured

---

## 📚 Related Documentation

- [Staff & Telegram README](./README_STAFF_TELEGRAM.md)
- [Quick Setup Guide](./TELEGRAM_QUICK_SETUP.md)
- [Complete Documentation](./STAFF_ROLE_TELEGRAM_DOCUMENTATION.md)
- [Implementation Status](./IMPLEMENTATION_STATUS.md)

---

## 🎉 Summary

**4 Demo Accounts Created:**
- 2x Staff (Receptionist, Housekeeper)
- 1x Supervisor (Front Desk Supervisor)
- 1x Manager (Front Office Manager)

**Each Account Has:**
- ✅ 30 days attendance
- ✅ 14 days shift schedule
- ✅ 2 leave requests
- ✅ 1 payslip
- ✅ 3 allowances

**Login Credentials:**
- Email: See list above
- Password: `demo123` (all accounts)

**Ready to Test!** 🚀

---

**Last Updated:** July 18, 2026  
**Command:** `python manage.py create_demo_staff`  
**Status:** ✅ Demo data ready for testing
