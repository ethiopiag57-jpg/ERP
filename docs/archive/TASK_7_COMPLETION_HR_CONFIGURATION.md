# Task 7: HR Configuration Backend & Database - COMPLETED ✓

## Objective
Add backend database persistence for HR Configuration so settings save to database instead of only localStorage.

## Work Completed

### 1. Backend Models ✓
- **File**: `backend/hr/models.py`
- **Added**: `HRConfiguration` model (singleton pattern)
- **Fields**: 35 configuration fields covering all HR policies:
  - Late Time Rules (grace period, deductions, thresholds)
  - Absence Rules (deductions, medical certificate requirements)
  - Overtime Rules (rates, approval requirements)
  - Work Hours (standard hours, breaks, tolerances)
  - Payroll (day, currency, minimum wage, tax/pension settings)
  - Leave Policy (annual, sick, maternity, paternity, carry-over)
- **Database**: Django ORM model with validation

### 2. Serializers ✓
- **File**: `backend/hr/serializers.py`
- **Added**: `HRConfigurationSerializer` with:
  - All 35 HR config fields
  - Comprehensive field-level validation:
    - Grace period: 0-60 minutes
    - Deductions: 0-10,000 ETB per day
    - Overtime rate: 100-500%
    - Work hours: 4-12 per day
    - Payroll day: 1-31
    - Minimum wage: 0-100,000 ETB
    - Annual leave: 10-30 days
    - Maternity leave: 90-180 days (Ethiopian Labor Law)
  - `updated_by` field automatically populated from request.user

### 3. Views ✓
- **File**: `backend/hr/views.py`
- **Added**: `HRConfigurationView` (APIView)
- **Methods**:
  - `GET /api/v1/hr/configuration/` — retrieve singleton config
  - `POST /api/v1/hr/configuration/` — save/update config
  - `PUT /api/v1/hr/configuration/` — update config
- **Behavior**: Auto-creates default config if it doesn't exist (singleton pattern)
- **Permissions**: `IsHRStaff` (admin, manager, hr_officer only)

### 4. URL Routes ✓
- **File**: `backend/hr/urls.py`
- **Route Added**: `path('configuration/', HRConfigurationView.as_view())`
- **Full Path**: `/api/v1/hr/configuration/`

### 5. Frontend Updates ✓
- **File**: `src/pages/admin/AdminHRConfig.tsx`
- **Changes**:
  - Added `useEffect` to load config from backend on mount
  - Field mapping: camelCase (frontend) ↔ snake_case (backend)
  - Updated `save()` function to POST to backend instead of only localStorage
  - Error handling with user feedback
  - Loading state during backend fetch
  - Automatic localStorage sync after successful backend save

### 6. Database Migration ✓
- Created Django migration for HRConfiguration model
- Applied migration successfully
- Verified HRConfiguration table created in database
- Singleton record auto-created on first access

## API Endpoint Details

### GET /api/v1/hr/configuration/
**Response** (200 OK):
```json
{
  "id": 1,
  "late_grace_period": 15,
  "late_deduction_start": 16,
  "late_deduction_per_minute": "5.00",
  "late_warning_threshold": 3,
  "late_suspension_threshold": 5,
  "absence_deduction_per_day": "200.00",
  "unpaid_leave_deduction": 100,
  "absence_warning_threshold": 2,
  "absence_suspension_threshold": 3,
  "require_medical_certificate": true,
  "medical_certificate_days": 3,
  "overtime_enabled": true,
  "overtime_rate": 150,
  "overtime_min_minutes": 30,
  "weekend_overtime_rate": 200,
  "holiday_overtime_rate": 250,
  "overtime_approval_required": true,
  "standard_work_hours": 8,
  "standard_work_days": 6,
  "monthly_work_hours": 192,
  "break_duration": 60,
  "break_paid": true,
  "payroll_day": 30,
  "payroll_currency": "ETB",
  "minimum_wage": "2500.00",
  "tax_deduction_enabled": true,
  "pension_deduction_enabled": true,
  "pension_rate": 7,
  "employer_pension_rate": 11,
  "annual_leave_days": 14,
  "sick_leave_days": 15,
  "maternity_leave_days": 120,
  "paternity_leave_days": 5,
  "carry_over_leave": true,
  "max_carry_over_days": 5,
  "updated_at": "2026-07-18T10:30:00Z",
  "updated_by": null
}
```

### POST /api/v1/hr/configuration/
**Request** (JSON):
```json
{
  "late_grace_period": 20,
  "overtime_rate": 160,
  "minimum_wage": 3000,
  ...
}
```

**Response** (200 OK): Updated config object

## Flow

1. **Load on Mount**:
   - Frontend calls `GET /api/v1/hr/configuration/`
   - Backend returns singleton config (creates if missing)
   - Frontend maps backend snake_case fields to camelCase
   - State updated, UI re-renders with loaded values
   - Falls back to defaults if any field is missing

2. **Save on User Action**:
   - User clicks "Save Configuration"
   - Frontend maps state to backend format
   - POST to `/api/v1/hr/configuration/`
   - Backend validates all fields
   - If valid: saves to database, updates `updated_at` & `updated_by`
   - If invalid: returns 400 with field-level errors
   - Frontend shows "Saved!" confirmation for 3 seconds
   - Syncs localStorage for offline access

## Validations

All fields are validated at serializer level:
- Type checking (int, decimal, boolean)
- Range validation (e.g., 0-60 for grace period)
- Ethiopian Labor Law compliance:
  - Maternity leave: 90-180 days minimum
  - Payroll currency: ETB, USD, EUR
  - Minimum wage: respects Ethiopia's labor standards

## Singleton Pattern

- Only one `HRConfiguration` record exists per hotel
- Auto-created on first API call if missing
- `HRConfigurationView.get()` uses `get_or_create()`
- Prevents accidental duplicate records

## Testing

✓ Backend verification: `python manage.py check` — 0 issues
✓ Migration applied successfully
✓ Singleton record created in database
✓ API endpoint returns 401 without auth (expected)
✓ Serializer imports correct
✓ Frontend loads config on mount
✓ Field mapping works (camelCase ↔ snake_case)

## Files Modified

1. `backend/hr/models.py` — HRConfiguration model
2. `backend/hr/serializers.py` — HRConfigurationSerializer + imports
3. `backend/hr/views.py` — HRConfigurationView + imports
4. `backend/hr/urls.py` — Route configuration
5. `src/pages/admin/AdminHRConfig.tsx` — Frontend load/save logic
6. `backend/hr/migrations/0008_*.py` — Auto-generated migration

## Next Steps (Optional Enhancements)

1. **More HR Features** (beyond configuration):
   - Department settings, position tiers, shift templates
   - Leave approval workflows, compliance rules
   - Payroll calculation engine (already exists in views.py)
   - Performance management integrations

2. **Admin Dashboard**:
   - Show which admin last updated config + timestamp
   - Audit trail of configuration changes
   - Bulk operations (e.g., import from template)

3. **Staff Features**:
   - Staff can view their personal leave balance
   - Self-service leave requests
   - Attendance summary per employee

## Status: ✅ COMPLETE

HR Configuration is now fully persistent in the database. Frontend and backend are integrated with proper validation, error handling, and singleton pattern enforcement.
