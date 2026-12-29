# HR System Validation Implementation

## Overview
Comprehensive validation has been added to both backend (Django) and frontend (React) for the HR system.

## ✅ Backend Validation (Django)

### Employee Serializer (`hr/serializers.py`)
- **Employee ID**: Min 3 chars, unique
- **Name**: Required, 2-200 chars
- **Email**: Required, valid format, unique
- **Phone**: Optional, must start with `+`, 10-20 chars, validates Ethiopian format (`+251XXXXXXXXX`)
- **Date of Birth**: Must be in past, age 16-80 years
- **Hire Date**: Required, not in future, not before 1950, min age 16 at hire
- **Basic Salary**: Non-negative, max 1,000,000 ETB, min 2,000 ETB (Ethiopia minimum wage check)

### Attendance Serializer
- **Date**: Required, max 7 days in future, max 1 year in past
- **Check-in/Check-out**: Validated for logical consistency (check-out after check-in)
- **Working Hours**: Non-negative, max 24 hours/day
- **Overtime**: Non-negative, max 12 hours/day

### Leave Request Serializer
- **Start Date**: Required, not more than 30 days in past
- **End Date**: Required, must be after start date
- **Days**: 1-365 days, must match date range calculation
- **Type**: Required, valid choice

### Device Serializer
- **Device Name**: Required, min 2 chars
- **Device ID**: Required, unique
- **IP Address**: Valid IPv4 format (0-255 per octet)
- **Port**: 1-65535
- **Location**: Required

### Payroll Serializer
- **Month**: Required, YYYY-MM format
- **Working Days**: 20-31 days
- **Overtime Rate**: 1.0-5.0x
- **Basic Salary**: Same as Employee validation

## ✅ Frontend Validation (React)

### Validation Utilities (`src/utils/validation.ts`)
Created comprehensive validation utility file with:
- `validateEmployeeName()`
- `validateEmail()`
- `validateEmployeeId()`
- `validatePhone()` - with Ethiopian format validation
- `validateDateOfBirth()` - age 16-80 validation
- `validateHireDate()` - cross-validates with DOB
- `validateBasicSalary()` - Ethiopian minimum wage check
- `validateAttendanceDate()`
- `validateCheckInOut()`
- `validateWorkingHours()`
- `validateOvertime()`
- `validateLeaveRequest()` - comprehensive leave validation
- `validateDeviceName()`, `validateDeviceId()`, `validateIPAddress()`, `validatePort()`
- `validatePayrollMonth()`, `validateWorkingDays()`, `validateOvertimeRate()`

### Employee Form (`src/pages/hr/HREmployees.tsx`)
✅ **Implemented:**
- Real-time validation on field blur
- Error state tracking with `errors` and `touched` states
- Visual feedback with red borders and error icons for invalid fields
- Form-level validation before submission
- Comprehensive validation for:
  - Employee ID
  - Name
  - Email
  - Phone (Ethiopian format)
  - Date of Birth (age validation)
  - Hire Date (cross-validated with DOB)
- Error messages displayed under each field

## 🔄 To Be Implemented

### Attendance Form
- Add validation to inline editing rows
- Validate check-in/check-out times
- Validate working hours calculations
- Prevent future dates beyond 7 days

### Leave Request Form
- Add comprehensive validation using `validateLeaveRequest()`
- Validate date ranges
- Cross-validate days with date range

### Device Form
- Add IP address validation
- Validate port ranges
- Ensure unique device IDs

### Payroll Form
- Add month format validation
- Validate working days (20-31)
- Validate overtime rates (1.0-5.0x)

## Validation Features

### Visual Feedback
- ✅ Red border on invalid fields
- ✅ Error icon (FaExclamationCircle) next to messages
- ✅ Red background tint on error fields
- ✅ Error messages under each field
- ✅ Form-level validation before submission

### User Experience
- **On Blur**: Validation runs when user leaves a field
- **On Change**: Error clears when user starts typing
- **On Submit**: All fields validated, first error shown in alert
- **Touch Tracking**: Only show errors for fields the user has interacted with

### Ethiopian Context
- Phone format: `+251XXXXXXXXX` (9 digits starting with 7 or 9)
- Minimum wage check: 2,500 ETB (warns if salary < 2,000 ETB)
- Age ranges: 16-80 years old
- Hire age: Minimum 16 years at time of hire

## Testing Checklist

### Employee Validation
- [ ] Try to submit empty name → should show error
- [ ] Try to submit invalid email → should show error
- [ ] Try phone without `+` → should show error
- [ ] Try Ethiopian phone with wrong format → should show error
- [ ] Try DOB in future → should show error
- [ ] Try DOB for someone under 16 → should show error
- [ ] Try hire date in future → should show error
- [ ] Try hire date where age < 16 → should show error
- [ ] Try salary < 2000 → should show warning
- [ ] Try salary > 1,000,000 → should show error

### Backend Validation
- [ ] Send invalid data via API → should return 400 with error details
- [ ] Try duplicate email → should return validation error
- [ ] Try duplicate employee ID → should return validation error

## Next Steps

1. **Immediate**: Add validation to remaining forms:
   - Attendance inline editing
   - Leave request form
   - Device form
   - Payroll form

2. **Enhancement**: Replace `alert()` with toast notifications for better UX

3. **Testing**: Create comprehensive test suite for validation functions

4. **Documentation**: Add inline comments for complex validation rules

## Files Modified

### Backend
- `backend/hr/serializers.py` - Added comprehensive validation
- `backend/hr/payroll_serializers.py` - Added payroll validation

### Frontend
- `src/utils/validation.ts` - ✅ Created (new file)
- `src/pages/hr/HREmployees.tsx` - ✅ Updated with validation
- Additional components pending:
  - `src/pages/hr/HRAttendance.tsx`
  - `src/pages/hr/HRLeaves.tsx`
  - `src/pages/hr/HRDevices.tsx`
  - `src/pages/hr/HRPayroll.tsx`

## Error Message Examples

### Employee Form
- "Employee name is required."
- "Email is required."
- "Please enter a valid email address."
- "Phone must start with country code (e.g., +251 for Ethiopia)."
- "Ethiopian phone format: +251 followed by 9 digits starting with 7 or 9."
- "Date of birth cannot be in the future."
- "Employee must be at least 16 years old."
- "Hire date cannot be in the future."
- "Employee must be at least 16 years old at time of hire."

### Attendance Form
- "Attendance date cannot be more than 7 days in the future."
- "Check-out time cannot be the same as check-in time."
- "Working hours cannot exceed 24 hours in a single day."
- "Overtime cannot exceed 12 hours per day."

### Leave Request Form
- "End date must be after start date."
- "Days (5) doesn't match date range (7 days)."
- "Leave request cannot exceed 365 days."
