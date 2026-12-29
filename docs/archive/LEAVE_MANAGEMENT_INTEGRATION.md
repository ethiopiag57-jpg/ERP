# Leave Management System — Complete Integration Guide

**Status**: ✅ Fully Integrated  
**Date**: July 21, 2026  
**Version**: 1.0.0

---

## Overview

The Leave Management System provides comprehensive tracking of employee leave requests, balances, and approvals. It includes automatic balance deduction, carry-over support, and multi-year tracking.

### Key Features

✅ **Leave Balance Tracking** — Per-employee × per-leave-type × year  
✅ **Automatic Deduction** — Balances update instantly when leaves are approved  
✅ **Balance Restoration** — Days restored if an approved leave is rejected  
✅ **Carry-Over Support** — Unused days from previous year can be carried forward  
✅ **Real-Time Validation** — Warns when requests exceed available balance  
✅ **Bulk Initialization** — Create all employee balance records with one click  
✅ **Admin Configuration** — Leave policies configurable via AdminHRConfig  
✅ **Employee Self-Service** — Staff can request leaves via StaffDashboard (API ready)

---

## Backend Implementation

### Models (`backend/hr/models.py`)

#### `LeaveBalance`
```python
class LeaveBalance(models.Model):
    employee       = ForeignKey(Employee)
    leave_type     = ForeignKey(LeaveType)
    year           = PositiveIntegerField(default=2026)
    allocated_days = DecimalField(max_digits=5, decimal_places=1, default=0)
    used_days      = DecimalField(max_digits=5, decimal_places=1, default=0)
    carry_over     = DecimalField(max_digits=5, decimal_places=1, default=0)
    
    @property
    def remaining_days(self):
        return max(0, self.allocated_days - self.used_days)
    
    def deduct(self, days):
        """Deduct approved days; clamped to zero."""
        self.used_days = min(self.allocated_days, self.used_days + Decimal(str(days)))
        self.save()
    
    def restore(self, days):
        """Restore days when an approved request is rejected/cancelled."""
        self.used_days = max(Decimal('0'), self.used_days - Decimal(str(days)))
        self.save()
```

**Unique Constraint**: `(employee, leave_type, year)` — one balance record per employee per type per year.

### API Endpoints

#### Balance Endpoints
```
GET    /api/v1/hr/leave-balances/               # List balances (filter: employee, year, leave_type)
POST   /api/v1/hr/leave-balances/               # Create/override a balance
PATCH  /api/v1/hr/leave-balances/<id>/          # Update allocated_days, carry_over
POST   /api/v1/hr/leave-balances/init/          # Bulk init for a year
```

#### Review Endpoint (Updated)
```
POST   /api/v1/hr/leaves/<id>/review/
Body:  { "status": "approved" | "rejected", "review_note": "..." }
```

**Auto-deduction logic**:
- When status changes to `approved` → calls `balance.deduct(leave.days)`
- When status changes from `approved` to `rejected` → calls `balance.restore(leave.days)`
- Creates balance record if it doesn't exist using `LeaveBalance.get_or_create_for()`

### Migration

**File**: `backend/hr/migrations/0015_leave_balance.py`

To apply:
```bash
cd backend
python manage.py migrate hr
```

---

## Frontend Implementation

### Type Definitions (`src/types/hr.ts`)

```typescript
export interface LeaveBalance {
  id:            number;
  employeeId:    number;
  employeeName:  string;
  employeeIdNo:  string;
  department:    string;
  leaveTypeId:   number;
  leaveTypeName: string;
  daysAllowed:   number;
  paid:          boolean;
  year:          number;
  allocatedDays: number;
  usedDays:      number;
  carryOver:     number;
  remainingDays: number;
}
```

### Context (`src/context/HRContext.tsx`)

**New State**:
```typescript
const [leaveBalances, setLeaveBalances] = useState<LeaveBalance[]>([]);
```

**New Actions**:
```typescript
refreshLeaveBalances:  (employeeId?: number) => Promise<void>
updateLeaveBalance:    (id: number, data: Partial<LeaveBalance>) => void
initLeaveBalances:     (year: number) => Promise<number>
```

**Enhanced `reviewLeave`**: Now automatically refetches balances after approval/rejection.

### UI (`src/pages/hr/HRLeaves.tsx`)

#### Three Tabs

**1. Leave Requests**
- Searchable/filterable table with status badges
- Shows **Balance Left** column with live remaining days
- Inline approve/reject with notes
- New request form with balance validation
- Warns if request exceeds remaining balance

**2. Balances**
- Employee × Leave Type matrix view
- Progress bars showing usage (used/allocated)
- Inline editing of `allocated_days` and `carry_over`
- **Init Balances** button — creates all missing records for selected year
- Refresh button to sync with backend

**3. Leave Types**
- Card view of all leave types
- Shows usage stats across all employees
- Displays active/pending request counts per type

---

## Configuration

### Admin HR Config (`src/pages/admin/AdminHRConfig.tsx`)

Leave policy fields already available in the "Leave Policy" tab:
- `annualLeaveDays` — default annual leave entitlement
- `sickLeaveDays` — sick leave days per year
- `maternityLeaveDays` / `paternityLeaveDays`
- `bereavementLeaveDays` / `marriageLeaveDays` / `studyLeaveDays`
- `carryOverLeave` — enable carry-over
- `maxCarryOverDays` — max days that can be carried to next year
- `leaveExpiryEnabled` / `leaveExpiryMonths`
- `requireLeaveApproval` / `minLeaveNoticeDays`

---

## Usage Workflow

### For HR Officers

#### Initial Setup
1. Navigate to **HR Module → Leave Management**
2. Switch to **Leave Types** tab
3. Click **Add Leave Type** and create types (Annual, Sick, etc.)
4. Switch to **Balances** tab
5. Select year (e.g., 2026) and click **Init Balances**
6. System creates balance records for all active employees

#### Processing Leave Requests
1. Switch to **Leave Requests** tab
2. Pending requests show with yellow badge
3. Click **Review** on any request
4. Add optional note and click ✓ (Approve) or ✗ (Reject)
5. Balance is automatically deducted on approval
6. Employee status changes to `on_leave` if leave starts today

#### Managing Balances
1. Go to **Balances** tab
2. Each row shows all leave types for one employee
3. Progress bars indicate usage
4. Click **Edit** icon to adjust `allocated_days` or `carry_over`
5. Changes save immediately to backend

### For Employees (Staff Self-Service)

Staff can submit leave requests via `StaffDashboard`:
```
POST /api/v1/hr/staff/leaves/
Body: {
  "leave_type": 1,
  "start_date": "2026-08-01",
  "end_date": "2026-08-05",
  "days": 5,
  "reason": "Family vacation"
}
```

Backend validates:
- No overlapping requests
- Days don't exceed leave type allowance
- Start/end date logic

---

## Data Flow

### Leave Approval Flow

```
┌──────────────┐
│ HR Reviews   │
│ Leave Request│
└──────┬───────┘
       │
       ▼
┌──────────────────────┐
│ POST /leaves/{id}/   │
│       review/        │
│ status: "approved"   │
└──────┬───────────────┘
       │
       ▼
┌─────────────────────────────────┐
│ LeaveReviewView.post()          │
│ 1. Change leave.status          │
│ 2. Get/create LeaveBalance      │
│ 3. balance.deduct(leave.days)   │
│ 4. Update employee.status       │
│ 5. Send Telegram notification   │
└─────────────┬───────────────────┘
              │
              ▼
┌─────────────────────────────┐
│ Frontend HRContext          │
│ refreshLeaveBalances()      │
└─────────────┬───────────────┘
              │
              ▼
┌─────────────────────────────┐
│ UI updates live             │
│ - Balance bar updates       │
│ - Remaining days decreases  │
│ - Request shows "approved"  │
└─────────────────────────────┘
```

### Balance Deduction Example

**Before Approval**:
```
Employee: Abebe Girma
Leave Type: Annual Leave
Allocated: 21.0 days
Used: 8.0 days
Remaining: 13.0 days
```

**Request**: 5 days annual leave

**After Approval**:
```
Allocated: 21.0 days
Used: 13.0 days  ← +5
Remaining: 8.0 days  ← auto-calculated
```

---

## Testing Checklist

### Backend Tests
```bash
cd backend
python manage.py shell
```

```python
from hr.models import Employee, LeaveType, LeaveBalance, LeaveRequest
from datetime import date

# Create test balance
emp = Employee.objects.first()
lt = LeaveType.objects.first()
bal = LeaveBalance.get_or_create_for(emp, lt, 2026)
print(f"Balance: {bal.remaining_days}d remaining")

# Test deduction
bal.deduct(5)
print(f"After deduction: {bal.remaining_days}d remaining")

# Test restoration
bal.restore(5)
print(f"After restore: {bal.remaining_days}d remaining")
```

### Frontend Tests
1. Create a leave request with days > remaining balance
   - ✅ Should show warning
2. Approve the request
   - ✅ Balance should decrease
   - ✅ Status badge turns green
3. Reject an approved request
   - ✅ Balance should increase
   - ✅ Status badge turns red
4. Init balances for new year
   - ✅ Creates N × M records (employees × leave types)
5. Edit allocated days
   - ✅ Remaining days recalculate
   - ✅ Progress bar updates

---

## Configuration Reference

### HRConfiguration Model Fields

All leave policy fields in `backend/hr/models.py`:

```python
# Core leave entitlements
annual_leave_days       = 14
sick_leave_days         = 15
maternity_leave_days    = 120
paternity_leave_days    = 5

# Extended leave types
bereavement_leave_days  = 3
marriage_leave_days     = 3
study_leave_days        = 5

# Carry-over policy
carry_over_leave        = True
max_carry_over_days     = 5

# Expiry
leave_expiry_enabled    = True
leave_expiry_months     = 12

# Approval workflow
require_leave_approval  = True
min_leave_notice_days   = 3
half_day_leave_enabled  = True

# Advance leave
leave_advance_enabled   = False
max_advance_leave_days  = 5

# Unpaid leave
unpaid_leave_enabled    = True
max_unpaid_leave_days   = 30
```

Editable via **Admin → HR Configuration** or `POST /api/v1/hr/configuration/`

---

## Advanced Features

### Carry-Over Logic (Manual)

At year-end, HR can manually adjust carry-over:

1. Go to **Balances** tab
2. Click **Edit** on any employee row
3. Set `Carry Over` field to unused days from previous year
4. Set `Allocated` to `entitlement + carry_over`

Example:
- 2025: 21 days allocated, 18 used → 3 days unused
- 2026: Set `Allocated = 21 + 3 = 24`, `Carry Over = 3`

### Multi-Year Balance History

Balances are year-specific. To view history:
- Filter by year in the Balances tab
- Each year's data is separate
- Useful for audits and compliance

### Reporting

Export leave data:
```
GET /api/v1/hr/reports/attendance/?month=2026-07
```

Includes `on_leave` count per employee.

---

## Troubleshooting

### Issue: Balance not deducting on approval
**Cause**: Migration not applied  
**Fix**: Run `python manage.py migrate hr`

### Issue: "Init Balances" creates 0 records
**Cause**: Records already exist OR no active employees  
**Fix**: Check employee status, verify year selection

### Issue: Remaining days negative
**Cause**: Request approved before balance was initialized  
**Fix**: Manually adjust `used_days` via edit mode

### Issue: Frontend shows stale balance
**Cause**: API refetch failed  
**Fix**: Click **Refresh** button in Balances tab

---

## Future Enhancements

### Potential Additions

1. **Auto Carry-Over Job** — Django management command to auto-transfer unused days at year-end
2. **Leave Calendar View** — Visual timeline showing all approved leaves
3. **Team Leave Conflicts** — Warn if too many team members are on leave simultaneously
4. **Leave Accrual** — Accumulate days monthly instead of yearly allocation
5. **Public Holiday Integration** — Exclude holidays from leave day count
6. **Approval Workflow** — Multi-level approval (supervisor → HR → management)
7. **Email Notifications** — In addition to Telegram notifications
8. **Leave History Export** — PDF payslip-style leave summary per employee

---

## API Reference

### Complete Endpoint List

```
# Leave Types
GET    /api/v1/hr/leave-types/
POST   /api/v1/hr/leave-types/
GET    /api/v1/hr/leave-types/{id}/
PATCH  /api/v1/hr/leave-types/{id}/
DELETE /api/v1/hr/leave-types/{id}/

# Leave Requests
GET    /api/v1/hr/leaves/
POST   /api/v1/hr/leaves/
GET    /api/v1/hr/leaves/{id}/
PATCH  /api/v1/hr/leaves/{id}/
DELETE /api/v1/hr/leaves/{id}/
POST   /api/v1/hr/leaves/{id}/review/

# Leave Balances (NEW)
GET    /api/v1/hr/leave-balances/
POST   /api/v1/hr/leave-balances/
PATCH  /api/v1/hr/leave-balances/{id}/
POST   /api/v1/hr/leave-balances/init/

# Staff Self-Service
GET    /api/v1/hr/staff/leaves/
POST   /api/v1/hr/staff/leaves/
GET    /api/v1/hr/staff/leave-recommendations/
```

---

## Summary

The Leave Management system is **fully integrated** at all levels:

✅ **Backend**: Models, serializers, views, URLs, migration  
✅ **Frontend**: Types, API calls, context, UI components  
✅ **Admin**: Policy configuration ready  
✅ **Staff**: Self-service API ready  
✅ **Logic**: Auto-deduction, restoration, validation  
✅ **UX**: Real-time balance tracking, warnings, progress bars

**Next Step**: Run `python manage.py migrate` and click "Init Balances" in the UI.
