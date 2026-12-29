# Shift Management - Database Storage Guide

## Overview
Yes, **ALL shift data is stored in the database**. The shift management system uses a robust database structure with two main models and complete integration with the HR system.

---

## Database Models

### 1. **Shift Model** (`hr_shift` table)
Stores shift type definitions and configurations.

#### Fields:
| Field | Type | Description |
|-------|------|-------------|
| `id` | BigAutoField | Primary key |
| `name` | CharField(100) | Unique shift name (e.g., "Morning Shift") |
| `shift_type` | CharField(20) | Type: morning/evening/night/rotational/flexible |
| `start_time` | TimeField | Shift start time (e.g., 08:00) |
| `end_time` | TimeField | Shift end time (e.g., 17:00) |
| `break_minutes` | PositiveIntegerField | Break duration in minutes (default: 30) |
| `split_session` | BooleanField | Two-session support (morning + afternoon) |
| `lunch_start` | TimeField | Lunch break start (for split sessions) |
| `lunch_end` | TimeField | Lunch break end (for split sessions) |
| `color` | CharField(50) | UI color code (e.g., "bg-amber-400") |
| `departments` | ManyToManyField | Associated departments |
| `description` | TextField | Shift description |
| `days_of_week` | JSONField | Working days [1,2,3,4,5] (Mon=1, Sun=7) |
| `is_active` | BooleanField | Active status |
| `created_at` | DateTimeField | Creation timestamp |

#### Example Data:
```python
{
    "name": "Morning Shift",
    "shift_type": "morning",
    "start_time": "08:00",
    "end_time": "17:00",
    "break_minutes": 30,
    "split_session": False,
    "color": "bg-amber-400",
    "days_of_week": [1, 2, 3, 4, 5],
    "is_active": True
}
```

---

### 2. **ShiftAssignment Model** (`hr_shiftassignment` table)
Links employees to specific shifts on specific dates.

#### Fields:
| Field | Type | Description |
|-------|------|-------------|
| `id` | BigAutoField | Primary key |
| `employee` | ForeignKey | Reference to Employee model |
| `shift` | ForeignKey | Reference to Shift model |
| `date` | DateField | Assignment date |
| `status` | CharField(20) | scheduled/completed/missed/swapped |
| `note` | TextField | Additional notes |
| `swapped_with` | ForeignKey | Employee swapped with (optional) |
| `created_at` | DateTimeField | Creation timestamp |

#### Constraints:
- **Unique Together**: `['employee', 'date', 'shift']` - Prevents duplicate assignments

#### Example Data:
```python
{
    "employee_id": 42,
    "shift_id": 5,
    "date": "2026-07-28",
    "status": "scheduled",
    "note": "",
    "swapped_with": None
}
```

---

## Database Relationships

```
┌─────────────────┐         ┌──────────────────┐         ┌─────────────────┐
│   Department    │◄────────┤      Shift       │────────►│  ShiftAssignment│
│                 │  M2M    │                  │   FK    │                 │
└─────────────────┘         └──────────────────┘         └─────────────────┘
                                                                   │
                                                                   │ FK
                                                                   ▼
                                                          ┌─────────────────┐
                                                          │    Employee     │
                                                          └─────────────────┘
```

---

## API Endpoints

### Shift Management
```
GET    /api/v1/hr/shifts/              # List all shifts
POST   /api/v1/hr/shifts/              # Create new shift
GET    /api/v1/hr/shifts/{id}/         # Get shift details
PUT    /api/v1/hr/shifts/{id}/         # Update shift
DELETE /api/v1/hr/shifts/{id}/         # Delete shift
```

### Shift Assignments
```
GET    /api/v1/hr/assignments/                    # List assignments
POST   /api/v1/hr/assignments/                    # Create assignment
GET    /api/v1/hr/assignments/{id}/               # Get assignment
PUT    /api/v1/hr/assignments/{id}/               # Update assignment
DELETE /api/v1/hr/assignments/{id}/               # Delete assignment
POST   /api/v1/hr/assignments/swap/               # Swap shifts
GET    /api/v1/hr/staff/shifts/                   # Staff view (own shifts)
```

---

## Database Operations

### Creating a Shift
```python
from hr.models import Shift, Department

shift = Shift.objects.create(
    name="Evening Shift",
    shift_type="evening",
    start_time="14:00",
    end_time="22:00",
    break_minutes=30,
    days_of_week=[1, 2, 3, 4, 5],
    is_active=True
)

# Add departments
housekeeping_dept = Department.objects.get(name="Housekeeping")
shift.departments.add(housekeeping_dept)
```

### Assigning Shift to Employee
```python
from hr.models import ShiftAssignment, Employee, Shift
from datetime import date

assignment = ShiftAssignment.objects.create(
    employee=Employee.objects.get(employee_id="EMP001"),
    shift=Shift.objects.get(name="Morning Shift"),
    date=date(2026, 7, 28),
    status="scheduled"
)
```

### Querying Shifts for a Week
```python
from datetime import date, timedelta

start_date = date(2026, 7, 28)
end_date = start_date + timedelta(days=7)

assignments = ShiftAssignment.objects.filter(
    date__gte=start_date,
    date__lt=end_date
).select_related('employee', 'shift')
```

---

## Integration with Other Systems

### 1. **Attendance System**
- Shift times used to calculate late arrivals
- Shift end times determine overtime
- Break minutes affect working hours calculation
- Split sessions support two check-in/check-out periods

```python
# Attendance record references shift
def calcLateMinutes(checkIn: str, shift_start: str) -> int:
    # Compares check-in time with shift start time
    return max(0, check_in_minutes - shift_start_minutes)
```

### 2. **Payroll System**
- Shift hours used for salary calculations
- Overtime calculated based on shift end times
- Night shift premiums applied automatically
- Holiday pay calculated with shift hours

### 3. **HR Configuration**
```python
class HRConfiguration(models.Model):
    # Shift tolerance settings
    check_in_tolerance = models.IntegerField(default=5)  # Minutes before shift
    check_out_tolerance = models.IntegerField(default=5)  # Minutes after shift
    
    # Late to absent conversion
    absence_late_to_absent_enabled = models.BooleanField(default=False)
    absence_late_to_absent_minutes = models.IntegerField(default=60)
```

---

## Frontend Integration

### Context Provider
All shift data is fetched and cached in `HRContext`:

```typescript
interface HRContextType {
  shifts: Shift[];
  assignments: ShiftAssignment[];
  loadShifts: () => Promise<void>;
  createShift: (data: any) => Promise<void>;
  updateShift: (id: number, data: any) => Promise<void>;
  deleteShift: (id: number) => Promise<void>;
  // Assignment methods
  assignShift: (data: any) => Promise<void>;
  updateAssignment: (id: number, data: any) => Promise<void>;
  deleteAssignment: (id: number) => Promise<void>;
}
```

### Shift Management Page
**Location**: `src/pages/hr/HRShifts.tsx`

**Features**:
- Create and edit shift types
- Weekly schedule calendar view
- Drag-and-drop shift assignments
- Shift swap functionality
- Color-coded shift visualization
- Split-session support
- Department filtering

---

## Migration Files

All database schema changes are tracked in migrations:

1. **Initial Creation**: `0001_initial.py`
   - Creates `Shift` and `ShiftAssignment` tables

2. **Split Session Support**: `0020_add_shift_session_fields.py`
   - Adds `split_session`, `lunch_start`, `lunch_end` fields

---

## Data Seeding

Demo data can be generated using management commands:

```bash
# Seed demo shifts and assignments
python manage.py seed_hr_demo

# Seed payroll data (includes shifts)
python manage.py seed_payroll_demo
```

**Seed Script Location**: `backend/hr/management/commands/seed_payroll_demo.py`

---

## Query Performance Optimization

### Recommended Queries
```python
# Efficient shift loading with prefetch
shifts = Shift.objects.prefetch_related('departments').filter(is_active=True)

# Efficient assignment loading
assignments = ShiftAssignment.objects.select_related(
    'employee', 
    'shift', 
    'employee__department'
).filter(date__range=[start_date, end_date])
```

### Database Indexes
- Primary keys on `id` fields (automatic)
- Unique index on `Shift.name`
- Composite unique index on `(employee, date, shift)`
- Foreign key indexes on relationships (automatic)

---

## Data Persistence Verification

To verify shift data is in the database:

```bash
# Django shell
python manage.py shell

# Check shifts
from hr.models import Shift, ShiftAssignment
print(f"Total Shifts: {Shift.objects.count()}")
print(f"Active Shifts: {Shift.objects.filter(is_active=True).count()}")
print(f"Total Assignments: {ShiftAssignment.objects.count()}")

# View recent assignments
for assignment in ShiftAssignment.objects.select_related('employee', 'shift')[:5]:
    print(f"{assignment.employee.name} - {assignment.shift.name} on {assignment.date}")
```

---

## Backup and Export

### Database Backup
```bash
# Export all shift data
python manage.py dumpdata hr.Shift hr.ShiftAssignment > shifts_backup.json

# Import shift data
python manage.py loaddata shifts_backup.json
```

### CSV Export (from frontend)
The HRShifts page includes CSV export functionality for:
- Shift definitions
- Weekly schedules
- Assignment history

---

## Summary

✅ **All shift data is stored in the PostgreSQL/MySQL database**
✅ **Two main tables**: `hr_shift` and `hr_shiftassignment`
✅ **Complete CRUD operations** via Django REST Framework API
✅ **Integrated with attendance, payroll, and HR configuration**
✅ **Full frontend management** via HRShifts.tsx component
✅ **Data persistence verified** through migrations and seeding
✅ **Performance optimized** with proper indexes and queries

The shift management system is production-ready with complete database persistence, API endpoints, and frontend integration.

---

## Related Files

**Backend**:
- `backend/hr/models.py` - Database models
- `backend/hr/serializers.py` - API serializers
- `backend/hr/views.py` - API views
- `backend/hr/urls.py` - URL routing
- `backend/hr/migrations/` - Database schema changes

**Frontend**:
- `src/pages/hr/HRShifts.tsx` - Shift management UI
- `src/pages/hr/HRAttendance.tsx` - Attendance with shift integration
- `src/context/HRContext.tsx` - State management
- `src/types/hr.ts` - TypeScript types

---

**Last Updated**: July 28, 2026
