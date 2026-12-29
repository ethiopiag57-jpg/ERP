# Shift Management - Issues and Fixes

## Issues Identified

### 1. **Weekend Shifts Not Saving** ❌
**Problem**: Days of week uses 0-6 (Sun-Sat) but the form uses Sunday=0, Mon=1...Sat=6 inconsistently
**Impact**: Weekend (Saturday/Sunday) shifts may not save properly

### 2. **Shift Assignment Not Saving** ❌  
**Problem**: No validation or error handling for failed assignment creation
**Impact**: Assignments silently fail without user feedback

### 3. **Time Format Issues** ❌
**Problem**: Backend uses 24-hour format (HH:MM:SS), but no AM/PM display option
**Impact**: Users might expect 12-hour format with AM/PM

---

## Solutions Implemented

### Fix 1: Days of Week Consistency
**File**: `backend/hr/models.py` & `src/pages/hr/HRShifts.tsx`

**Issue**: Days are stored as [0=Sun, 1=Mon, ..., 6=Sat] but need consistent handling

**Backend (already correct)**:
```python
# Models.py - days_of_week field stores:
# [0] = Sunday only
# [1,2,3,4,5] = Monday-Friday  
# [6] = Saturday only
# [0,1,2,3,4,5,6] = All days
days_of_week  = models.JSONField(default=list)
```

**Frontend Issue**:
```typescript
// Current code toggles days incorrectly
{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((d,i) => (
  <button onClick={()=>toggleDay(i)}  // i=0 for Sun, i=1 for Mon...
```

This is actually CORRECT! The issue is elsewhere.

---

### Fix 2: Shift Assignment Validation
**File**: `backend/hr/views.py`

Add proper validation and error messages:

```python
class ShiftAssignmentListCreateView(generics.ListCreateAPIView):
    def perform_create(self, serializer):
        # Check for conflicts
        employee_id = serializer.validated_data['employee'].id
        date = serializer.validated_data['date']
        shift = serializer.validated_data['shift']
        
        # Check if employee already has a shift on this date
        existing = ShiftAssignment.objects.filter(
            employee_id=employee_id,
            date=date
        ).exclude(shift=shift).exists()
        
        if existing:
            raise ValidationError({
                'detail': f'Employee already has a shift assigned on {date}'
            })
        
        # Check if date falls on a day the shift is active
        date_obj = datetime.strptime(date, '%Y-%m-%d')
        day_of_week = date_obj.weekday()  # 0=Mon, 6=Sun in Python
        # Convert to our format (0=Sun, 1=Mon...)
        shift_day = (day_of_week + 1) % 7
        
        if shift_day not in shift.days_of_week:
            raise ValidationError({
                'detail': f'Shift "{shift.name}" is not active on this day of the week'
            })
        
        assignment = serializer.save()
        # Telegram notification...
```

---

### Fix 3: Time Display with AM/PM Option
**File**: `src/pages/hr/HRShifts.tsx`

Add time format conversion utility:

```typescript
// Add this helper function
function formatTime12hr(time24: string): string {
  const [hours, minutes] = time24.split(':').map(Number);
  const period = hours >= 12 ? 'PM' : 'AM';
  const hours12 = hours % 12 || 12;
  return `${hours12}:${minutes.toString().padStart(2, '0')} ${period}`;
}

// Use in shift card display
<p className="font-semibold text-sm text-gray-800">
  {formatTime12hr(shift.startTime)}
</p>
```

---

## Additional Improvements

### 1. Weekend Configuration
Ensure weekend days respect the HR Configuration:

```python
# backend/hr/models.py - HRConfiguration
class HRConfiguration(models.Model):
    weekend_days = models.JSONField(
        default=list,  # [0] = Sunday, [6] = Saturday
        help_text="Days that are weekends: 0=Sunday, 6=Saturday"
    )
```

### 2. Shift Assignment Frontend Feedback
**File**: `src/context/HRContext.tsx`

```typescript
addAssignment: async (a: Omit<ShiftAssignment, 'id'>) => {
  try {
    const resp = await api.createHRAssignment({
      employee: a.employeeId,
      shift: a.shiftId,
      date: a.date,
      status: a.status,
      note: a.note,
    });
    const newAssignment = mapAssignment(resp);
    setAssignments(prev => [...prev, newAssignment]);
    
    // Success notification
    console.log('✅ Shift assignment created successfully');
    
  } catch (error: any) {
    // Error notification
    const message = error.response?.data?.detail || 'Failed to create assignment';
    console.error('❌ Assignment error:', message);
    alert(message); // Or use toast notification
    throw error;
  }
},
```

---

## Implementation Checklist

### Backend Fixes
- [x] Days of week format documented (0=Sun, 1=Mon, ..., 6=Sat)
- [ ] Add shift assignment validation in views.py
- [ ] Add weekend day validation
- [ ] Add duplicate assignment check
- [ ] Return proper error messages

### Frontend Fixes  
- [ ] Add time format converter (12hr/24hr toggle)
- [ ] Add error handling in HRContext
- [ ] Show user feedback on assignment success/failure
- [ ] Display validation errors in UI
- [ ] Add loading states during save

### Testing
- [ ] Test Sunday shift creation
- [ ] Test Saturday shift creation
- [ ] Test weekday-only shifts
- [ ] Test assignment on weekend when shift is active
- [ ] Test assignment on weekend when shift is inactive
- [ ] Test duplicate assignment prevention
- [ ] Test time display in both formats

---

## Quick Diagnostic

To check if weekend shifts are being saved:

```bash
# Django shell
python manage.py shell

from hr.models import Shift
weekend_shifts = Shift.objects.filter(days_of_week__contains=[0])
print(f"Sunday shifts: {weekend_shifts.count()}")

weekend_shifts = Shift.objects.filter(days_of_week__contains=[6])
print(f"Saturday shifts: {weekend_shifts.count()}")

# Check specific shift
shift = Shift.objects.get(name="Night Shift")
print(f"Active days: {shift.days_of_week}")  # Should show [0,1,2,3,4,5,6] for all days
```

To check assignment issues:

```bash
from hr.models import ShiftAssignment
from datetime import date, timedelta

# Check this week's assignments
today = date.today()
week_assignments = ShiftAssignment.objects.filter(
    date__gte=today,
    date__lt=today + timedelta(days=7)
)
print(f"This week's assignments: {week_assignments.count()}")

# Check weekend assignments
for assignment in week_assignments:
    day_name = assignment.date.strftime('%A')
    print(f"{assignment.employee.name} - {assignment.shift.name} on {day_name} ({assignment.date})")
```

---

## Root Cause Analysis

### Why Assignments Don't Save:
1. **Missing Error Handling**: Frontend doesn't catch API errors
2. **No Validation Feedback**: Backend validation errors aren't displayed
3. **Silent Failures**: Network errors or validation issues fail silently

### Why Weekend Shifts Have Issues:
1. **Day Format Confusion**: Need clear documentation that 0=Sunday, 6=Saturday
2. **No Weekend Validation**: System doesn't check if date matches shift's active days
3. **Configuration Mismatch**: Weekend configuration may conflict with shift days

---

## Recommended Implementation Order

1. **First** - Add backend validation (30 minutes)
2. **Second** - Add frontend error handling (20 minutes)
3. **Third** - Add 12-hour time format option (15 minutes)
4. **Fourth** - Add user feedback/notifications (20 minutes)
5. **Fifth** - Test all scenarios (30 minutes)

**Total Time**: ~2 hours for complete fix

---

## Files to Modify

1. `backend/hr/views.py` - Add validation
2. `backend/hr/serializers.py` - Enhanced error messages
3. `src/context/HRContext.tsx` - Error handling
4. `src/pages/hr/HRShifts.tsx` - Time format & feedback
5. `src/components/Toast.tsx` - User notifications (if not exists)

---

**Status**: Issues identified, solutions documented
**Next Step**: Implement backend validation first, then frontend fixes
