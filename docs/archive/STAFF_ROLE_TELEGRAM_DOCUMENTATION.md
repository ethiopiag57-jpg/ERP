# Staff Role System & Telegram Integration Documentation

## Overview
This document describes the newly implemented staff role system and Telegram bot integration for the Bloom Addis Hotel HR System.

---

## 🎯 Features Implemented

### 1. Staff Role System
- **Role-based Access Control**: Employees can have different roles (Staff, Supervisor, Manager, HR Officer)
- **Self-Service Dashboard**: Staff members can view their own information without HR permissions
- **Restricted Data Access**: Staff can only view/modify their own records

### 2. Telegram Bot Integration
- **Automated Notifications**: Send real-time updates to employees via Telegram
- **Rich HTML Formatting**: Messages include emojis, bold text, and structured information
- **Event-driven**: Notifications triggered by HR system events (shift assignments, leave approvals, payslips, etc.)

---

## 📊 Database Changes

### Employee Model Updates

**New Fields Added:**

```python
class Employee(models.Model):
    # ... existing fields ...
    
    role = models.CharField(
        max_length=20, 
        choices=ROLE_CHOICES, 
        default='staff',
        help_text='Employee role for access control'
    )
    
    telegram_chat_id = models.CharField(
        max_length=100, 
        blank=True,
        help_text='Telegram chat ID for bot notifications'
    )
```

**Role Choices:**
- `staff` - Regular employee (default)
- `supervisor` - Team supervisor
- `manager` - Department manager
- `hr_officer` - HR personnel

### Migration
Migration file created: `hr/migrations/0005_employee_role_employee_telegram_chat_id.py`

**To apply migration:**
```bash
cd backend
python manage.py migrate hr
```

---

## 🔔 Telegram Integration

### Setup Instructions

#### 1. Create Telegram Bot

1. Open Telegram and search for `@BotFather`
2. Send `/newbot` command
3. Follow prompts to name your bot (e.g., "Bloom Addis HR Bot")
4. Save the **Bot Token** provided (looks like: `123456789:ABCdefGHIjklMNOpqrsTUVwxyz`)

#### 2. Configure Backend

Add to `backend/.env.production` or `backend/.env.local`:

```env
TELEGRAM_BOT_TOKEN=your_bot_token_here
```

Or in `backend/hotel_backend/settings.py`:

```python
TELEGRAM_BOT_TOKEN = os.getenv('TELEGRAM_BOT_TOKEN', '')
```

#### 3. Get Employee Chat IDs

Employees need to start a conversation with your bot:

1. Employee searches for bot in Telegram (using bot username from BotFather)
2. Employee sends `/start` command
3. Bot responds with their Chat ID
4. HR adds this Chat ID to employee profile in admin panel

**Alternative Method - Use ID Bot:**
1. Employee messages `@userinfobot` on Telegram
2. Bot responds with their Chat ID
3. HR adds Chat ID to employee profile

#### 4. Update Employee Records

HR officers can add Telegram Chat IDs via:
- Admin panel: Edit Employee → Telegram Chat ID field
- API: PATCH `/api/v1/hr/employees/{id}/` with `telegram_chat_id`
- Staff self-service: PATCH `/api/v1/hr/staff/profile/` with `telegram_chat_id`

---

## 🚀 API Endpoints

### Staff Self-Service Endpoints

All endpoints require authentication (`Authorization: Bearer <token>`)

#### GET `/api/v1/hr/staff/dashboard/`
**Description:** Get employee's complete dashboard data

**Response:**
```json
{
  "employee": {
    "id": 1,
    "employee_id": "EMP001",
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "+251912345678",
    "department": "Front Office",
    "position": "Receptionist",
    "role": "staff",
    "hire_date": "2024-01-15",
    "photo": "http://example.com/media/hr/employees/photo.jpg"
  },
  "attendance_summary": {
    "present": 20,
    "late": 2,
    "absent": 0,
    "on_leave": 1,
    "total_hours": 168.5,
    "overtime": 5.0
  },
  "leave_balance": [
    {
      "leave_type": "Annual Leave",
      "allowed": 21,
      "used": 5,
      "remaining": 16
    }
  ],
  "pending_leaves": [...],
  "recent_shifts": [...],
  "latest_payslip": {...}
}
```

#### GET `/api/v1/hr/staff/leaves/`
**Description:** View own leave requests

**Query Parameters:**
- None (automatically filtered to logged-in employee)

#### POST `/api/v1/hr/staff/leaves/`
**Description:** Create new leave request

**Request Body:**
```json
{
  "leave_type": 1,
  "start_date": "2026-08-01",
  "end_date": "2026-08-05",
  "days": 5,
  "reason": "Family vacation"
}
```

#### GET `/api/v1/hr/staff/attendance/?month=2026-07`
**Description:** View own attendance records

**Query Parameters:**
- `month` (optional): Filter by month (YYYY-MM format)

#### GET `/api/v1/hr/staff/shifts/?start_date=2026-07-01&end_date=2026-07-31`
**Description:** View assigned shifts

**Query Parameters:**
- `start_date` (optional): Filter from date
- `end_date` (optional): Filter to date

#### GET `/api/v1/hr/staff/payslips/`
**Description:** View own payslips

**Response:**
```json
[
  {
    "id": 1,
    "run": {
      "id": 1,
      "month": "2026-07"
    },
    "basic_salary": "15000.00",
    "gross_income": "22000.00",
    "net_pay": "18500.00",
    "income_tax": "2800.00",
    "working_days": 26,
    "overtime_hours": "8.00"
  }
]
```

#### GET `/api/v1/hr/staff/leave-recommendations/?leave_type_id=1&days=5`
**Description:** Get smart recommendations for leave requests

**Query Parameters:**
- `leave_type_id` (required): ID of leave type
- `days` (required): Number of days requested

**Response:**
```json
{
  "leave_type": "Annual Leave",
  "allowed_days": 21,
  "used_days": 5,
  "remaining_days": 16,
  "requested_days": 5,
  "can_request": true,
  "recommendations": [
    {
      "type": "success",
      "message": "You have sufficient leave balance: 16 days remaining."
    },
    {
      "type": "info",
      "message": "Consider starting your leave next month for better processing time."
    }
  ]
}
```

#### PATCH `/api/v1/hr/staff/profile/`
**Description:** Update limited profile fields

**Allowed Fields:**
- `phone`
- `address`
- `telegram_chat_id`

**Request Body:**
```json
{
  "phone": "+251923456789",
  "telegram_chat_id": "123456789"
}
```

---

## 📱 Telegram Notification Events

### 1. Shift Assignment
**Triggered:** When a shift is assigned to an employee
**Function:** `notify_shift_assignment(employee, shift, start_date, end_date)`

**Message Example:**
```
🔔 Shift Assignment Notification

Hello John Doe! 👋

You have been assigned to a new shift:

📅 Shift: Morning Shift
⏰ Time: 08:00 - 16:00
📆 Period: 2026-07-20 to 2026-07-20
⏸️ Break: 30 minutes

Please confirm your availability.
```

### 2. Leave Request Approved
**Triggered:** When HR approves a leave request
**Function:** `notify_leave_approved(employee, leave_request)`

**Message Example:**
```
✅ Leave Request Approved

Hello John Doe! 🎉

Your leave request has been APPROVED:

📅 Type: Annual Leave
📆 From: 2026-08-01
📆 To: 2026-08-05
📊 Days: 5 days

Enjoy your time off! 🌴
```

### 3. Leave Request Rejected
**Triggered:** When HR rejects a leave request
**Function:** `notify_leave_rejected(employee, leave_request, reason)`

**Message Example:**
```
❌ Leave Request Rejected

Hello John Doe,

Unfortunately, your leave request has been rejected.

📅 Type: Annual Leave
📆 Period: 2026-08-01 to 2026-08-05
📊 Days: 5 days

Reason: Department is understaffed during this period

Please contact HR for more information.
```

### 4. Payslip Generated
**Triggered:** When monthly payroll is processed
**Function:** `notify_payslip_generated(employee, payslip)`

**Message Example:**
```
💰 Payslip Available

Hello John Doe! 📄

Your payslip for 2026-07 is now available:

💵 Net Salary: 18500.00 ETB
⏰ Working Days: 26
⚡ Overtime: 8.0 hours

Login to view full details.
```

### 5. Late Arrival Alert
**Triggered:** When employee checks in late
**Function:** `notify_late_arrival(employee, attendance, minutes_late)`

**Message Example:**
```
⚠️ Late Arrival Recorded

Hello John Doe,

Your check-in time was recorded as late today:

📅 Date: 2026-07-18
⏰ Check-in: 08:45
⏱️ Late by: 45 minutes

Please try to arrive on time. Frequent late arrivals may affect your attendance record.
```

### 6. Overtime Approval (Manager Notification)
**Triggered:** When employee works overtime
**Function:** `notify_overtime_approval_needed(manager, employee, hours)`

### 7. Daily Summary (Manager Notification)
**Triggered:** End of day (scheduled task)
**Function:** `send_daily_summary(manager, stats)`

### 8. Weekly Report (Employee Notification)
**Triggered:** End of week (scheduled task)
**Function:** `send_weekly_report(employee, stats)`

### 9. Attendance Reminder
**Triggered:** Start of shift (scheduled task)
**Function:** `notify_attendance_reminder(employee, date)`

---

## 🛠️ Technical Implementation

### Telegram Integration Module
**File:** `backend/hr/telegram_integration.py`

**Key Components:**

```python
class TelegramNotifier:
    """Main class for sending Telegram notifications"""
    
    def __init__(self):
        self.bot_token = getattr(settings, 'TELEGRAM_BOT_TOKEN', None)
        self.api_url = f"https://api.telegram.org/bot{self.bot_token}"
    
    def send_message(self, chat_id: str, message: str, parse_mode: str = 'HTML') -> bool:
        """Send a message to a Telegram chat"""
        # Implementation...
```

**Helper Functions:**
```python
# Global instance
telegram_notifier = TelegramNotifier()

# Shortcut functions
def notify_shift_assignment(employee, shift, start_date, end_date):
    return telegram_notifier.notify_shift_assignment(employee, shift, start_date, end_date)
```

### View Integration
**File:** `backend/hr/views.py`

Telegram notifications are integrated at key points:

```python
# Import at top
from .telegram_integration import (
    notify_shift_assignment,
    notify_leave_approved,
    notify_leave_rejected,
    notify_payslip_generated,
)

# In LeaveReviewView
if new_status == 'approved':
    notify_leave_approved(leave.employee, leave)
elif new_status == 'rejected':
    notify_leave_rejected(leave.employee, leave, leave.review_note)

# In ShiftAssignmentListCreateView
def perform_create(self, serializer):
    assignment = serializer.save()
    notify_shift_assignment(
        assignment.employee,
        assignment.shift,
        assignment.date,
        assignment.date
    )

# In PayrollRunProcessView
for payslip in payslips:
    notify_payslip_generated(payslip.employee, payslip)
```

---

## 🎨 Frontend Components

### Staff Dashboard Component
**File:** `src/pages/hr/StaffDashboard.tsx`

**Features:**
- Overview tab with key metrics
- Attendance summary card
- Leave balance visualization
- Latest payslip display
- Pending leave requests table
- Upcoming shifts calendar

**Usage:**
```typescript
import StaffDashboard from '@/pages/hr/StaffDashboard';

// In router
<Route path="/hr/staff/dashboard" element={<StaffDashboard />} />
```

---

## 🔒 Security & Permissions

### Authentication
- All staff endpoints require valid JWT token
- Token must belong to an employee with `employee_profile` relationship

### Authorization
- Staff can only access their own data
- Automatic filtering by `employee.user = request.user`
- No access to other employees' records

### Data Protection
- Sensitive fields (salary, tax) only visible in payslips
- Personal information updates restricted to safe fields
- Leave requests require approval workflow

---

## 📝 Configuration Checklist

### Backend Setup
- [x] Employee model updated with `role` and `telegram_chat_id`
- [x] Migrations created and applied
- [x] Telegram integration module created
- [x] Staff self-service views implemented
- [x] URL routes configured
- [x] Settings updated with `TELEGRAM_BOT_TOKEN`
- [x] `requests` library added to requirements.txt

### Telegram Bot Setup
- [ ] Create bot with @BotFather
- [ ] Get bot token
- [ ] Add token to environment variables
- [ ] Create welcome message for bot
- [ ] Test bot connectivity

### Employee Setup
- [ ] Get employee Telegram chat IDs
- [ ] Update employee records with chat IDs
- [ ] Test notifications for each event type
- [ ] Train staff on using bot

### Frontend Setup
- [x] Staff Dashboard component created
- [ ] Add route to router configuration
- [ ] Update navigation menu
- [ ] Test authentication flow
- [ ] Test all dashboard features

---

## 🧪 Testing Guide

### Backend API Testing

**Test Staff Dashboard:**
```bash
# Login as employee
TOKEN=$(curl -X POST http://localhost:8000/api/v1/accounts/login/ \
  -H "Content-Type: application/json" \
  -d '{"email": "employee@example.com", "password": "password"}' \
  | jq -r '.access')

# Get dashboard
curl -X GET http://localhost:8000/api/v1/hr/staff/dashboard/ \
  -H "Authorization: Bearer $TOKEN"
```

**Test Leave Request:**
```bash
curl -X POST http://localhost:8000/api/v1/hr/staff/leaves/ \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "leave_type": 1,
    "start_date": "2026-08-01",
    "end_date": "2026-08-05",
    "days": 5,
    "reason": "Vacation"
  }'
```

**Test Telegram Notification:**
```python
# In Django shell
python manage.py shell

from hr.models import Employee
from hr.telegram_integration import telegram_notifier

# Get employee with telegram_chat_id
employee = Employee.objects.get(email='test@example.com')

# Send test message
telegram_notifier.send_message(
    employee.telegram_chat_id,
    "<b>Test Message</b>\n\nThis is a test notification! 🎉"
)
```

### Frontend Testing

1. **Login as employee** (with user account linked to Employee)
2. **Access `/hr/staff/dashboard`**
3. **Verify data loads:**
   - Employee profile displays
   - Attendance summary shows
   - Leave balance appears
   - Latest payslip visible
4. **Test navigation** between tabs
5. **Verify responsive design** on mobile

---

## 🔧 Troubleshooting

### Telegram Bot Not Sending Messages

**Problem:** Notifications not received

**Solutions:**
1. Check `TELEGRAM_BOT_TOKEN` is set correctly
2. Verify employee has valid `telegram_chat_id`
3. Check bot token has not expired
4. Ensure bot is not blocked by user
5. Check server has internet connectivity
6. Review logs: `python manage.py shell` → check `logger` output

### Staff Dashboard Shows 404

**Problem:** Employee profile not found

**Solutions:**
1. Verify user has linked Employee record (`user.employee_profile`)
2. Check employee status is 'active'
3. Ensure JWT token is valid
4. Check database relationships

### Leave Recommendations Not Working

**Problem:** API returns errors

**Solutions:**
1. Verify `leave_type_id` exists
2. Check `days` parameter is integer
3. Ensure employee has leave records
4. Check LeaveType configuration

---

## 📚 Additional Resources

### Related Documentation
- [HR System README](./HR_SYSTEM_README.md)
- [Validation Summary](./VALIDATION_SUMMARY.md)
- [Test Case Documentation](./backend/TEST_CASE_DOCUMENTATION.md)

### External Links
- [Telegram Bot API Documentation](https://core.telegram.org/bots/api)
- [BotFather Commands](https://core.telegram.org/bots#6-botfather)
- [Django REST Framework Permissions](https://www.django-rest-framework.org/api-guide/permissions/)

---

## 🎯 Next Steps

### Recommended Enhancements

1. **Telegram Bot Commands**
   - `/status` - Check attendance status
   - `/leave` - Quick leave request
   - `/shifts` - View upcoming shifts
   - `/help` - Bot usage guide

2. **Advanced Notifications**
   - Birthday reminders
   - Anniversary notifications
   - Training session reminders
   - Performance review alerts

3. **Dashboard Enhancements**
   - Interactive charts (Chart.js)
   - Export payslips to PDF
   - Leave request workflow
   - Attendance calendar view

4. **Mobile App**
   - React Native app
   - Push notifications
   - Biometric check-in
   - Offline mode

---

## 📞 Support

For questions or issues:
- Check troubleshooting section above
- Review test case documentation
- Contact HR system administrator

---

**Document Version:** 1.0  
**Last Updated:** July 18, 2026  
**Author:** Kiro AI Assistant
