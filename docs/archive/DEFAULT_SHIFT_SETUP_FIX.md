# Default Shift Feature — Setup & Troubleshooting

## ✅ What Was Built

A "Default Shift" toggle that, when enabled, **automatically assigns that shift to ALL active employees** for the next 90 days.

---

## 🔧 Required Setup Steps

### Step 1: Run Migrations

**Both migrations must be run:**

```bash
cd backend
python manage.py migrate
```

Expected output:
```
Applying hr.0022_hrconfiguration_default_shifts... OK
Applying hr.0023_add_shift_is_default... OK
```

**These migrations add:**
- `default_weekday_shift` field to HRConfiguration
- `default_saturday_shift` field to HRConfiguration  
- `default_shift_days_ahead` field to HRConfiguration
- `is_default` field to Shift model

### Step 2: Verify Backend Changes

Check the Shift model has the new field:

```bash
python manage.py shell -c "from hr.models import Shift; print([f.name for f in Shift._meta.get_fields() if 'default' in f.name])"
```

Expected output:
```
['default_weekday_config', 'default_saturday_config', 'is_default']
```

### Step 3: Restart Frontend

After migrations run, restart your frontend dev server:

```bash
# Stop current server (Ctrl+C)
npm run dev
```

---

## 🐛 Troubleshooting

### Issue 1: "useHR must be used within HRProvider"

**Cause:** JavaScript module error preventing React tree from mounting

**Fix:** Already fixed — `formatTime12hr` undefined reference was removed

**Verify:** Refresh browser, error should be gone

### Issue 2: Default Shift Toggle Doesn't Create Assignments

**Symptom:** You toggle "Default" ON, save shift, but no assignments are created

**Possible Causes:**
1. Migration 0023 not run yet
2. Backend views don't have the auto-assign logic
3. Frontend not refreshing assignments after save

**Fix:**

#### A. Verify migration status
```bash
cd backend
python manage.py showmigrations hr | findstr /C:"0023"
```

Should show:
```
[X] 0023_add_shift_is_default
```

If shows `[ ]` (not applied), run:
```bash
python manage.py migrate
```

#### B. Verify backend has the logic

Check `backend/hr/views.py` has `_apply_default_shift_to_all` function:

```bash
python manage.py shell -c "from hr.views import _apply_default_shift_to_all; print('OK')"
```

Should print: `OK`

#### C. Test backend directly

```bash
python manage.py shell
```

Then:
```python
from hr.models import Shift, ShiftAssignment, Employee
from hr.views import _apply_default_shift_to_all

# Create a test shift
shift = Shift.objects.create(
    name="Test Default Shift",
    shift_type="morning",
    start_time="09:00",
    end_time="17:00",
    break_minutes=60,
    days_of_week=[1,2,3,4,5],  # Mon-Fri
    is_default=True,
    is_active=True
)

# Apply to all employees
count = _apply_default_shift_to_all(shift, days_ahead=90)
print(f"Created {count} assignments")

# Verify
total = ShiftAssignment.objects.filter(shift=shift).count()
print(f"Total assignments for this shift: {total}")

# Cleanup
ShiftAssignment.objects.filter(shift=shift).delete()
shift.delete()
```

Expected: Should create assignments (e.g., "Created 450 assignments" for 5 employees × 90 days)

### Issue 3: Frontend Shows Default Badge But No Assignments

**Symptom:** Gold "Default · All Employees" badge shows on shift card, but Weekly Schedule is empty

**Cause:** Frontend state not refreshed after backend creates assignments

**Fix:**

The frontend should automatically refresh when you:
1. Create a shift with Default ON
2. Edit a shift and toggle Default ON

If not refreshing, check browser console for errors.

**Manual refresh:**
1. Go to **HR → Shifts**  
2. Click **Weekly Schedule** tab
3. Change week (click left/right arrows)
4. Assignments should load

### Issue 4: "Failed to create shift" Error

**Symptom:** Alert popup says "Failed to create shift"

**Causes:**
1. Backend not running
2. API endpoint error
3. Permission denied
4. Field validation error

**Debugging:**

1. **Check browser console** (F12 → Console tab)
   - Look for red error messages
   - Note the HTTP status code (400, 403, 500, etc.)

2. **Check backend logs**
   ```bash
   # In backend terminal where Django is running
   # Look for error traceback
   ```

3. **Test API directly**
   ```bash
   curl -X POST http://localhost:8000/api/v1/hr/shifts/ \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer YOUR_TOKEN" \
     -d '{
       "name": "Test Shift",
       "shift_type": "morning",
       "start_time": "09:00",
       "end_time": "17:00",
       "break_minutes": 60,
       "days_of_week": [1,2,3,4,5],
       "is_default": true,
       "is_active": true
     }'
   ```

### Issue 5: Default Assignments Not Respecting Active Days

**Symptom:** Shift is Mon-Fri only, but assignments created for Saturday/Sunday too

**Cause:** Day-of-week conversion bug or wrong days selected

**Fix:**

1. **Check active days in UI:**
   - Edit the shift
   - Verify correct days are selected (blue highlight)
   - Monday = index 1, Sunday = index 0

2. **Check database:**
   ```python
   from hr.models import Shift
   shift = Shift.objects.get(name="Your Shift Name")
   print(f"Days of week: {shift.days_of_week}")
   # Should be [1,2,3,4,5] for Mon-Fri
   # Should be [6] for Saturday
   # Should be [0] for Sunday
   ```

3. **If wrong, update:**
   ```python
   shift.days_of_week = [1,2,3,4,5]  # Mon-Fri
   shift.save()
   ```

### Issue 6: Duplicate Assignments Created

**Symptom:** Employee has 2+ assignments for the same date

**Cause:** Auto-assign logic not checking for existing assignments properly

**Fix:**

The backend has this protection:
```python
if ShiftAssignment.objects.filter(employee=emp, date=d).exists():
    continue  # Skip
```

If duplicates still occur:

1. **Check backend code** — make sure `_apply_default_shift_to_all` has the exists() check

2. **Clean up duplicates:**
```python
from hr.models import ShiftAssignment
from django.db.models import Count

# Find duplicates
dupes = (ShiftAssignment.objects
    .values('employee', 'date')
    .annotate(count=Count('id'))
    .filter(count__gt=1))

print(f"Found {len(dupes)} duplicate date/employee combos")

# Delete all but one per employee/date
for d in dupes:
    assignments = ShiftAssignment.objects.filter(
        employee_id=d['employee'],
        date=d['date']
    ).order_by('id')
    
    # Keep first, delete rest
    for a in assignments[1:]:
        a.delete()
```

---

## 📊 How It Works (Technical Flow)

### Creating Default Shift

```
User clicks "Create Shift"
    ↓
Toggles "Default" ON
    ↓
Fills in shift details (name, times, active days)
    ↓
Clicks "Save"
    ↓
Frontend: addShift() called
    ↓
POST /api/v1/hr/shifts/
    {
      name: "Office Hours",
      shift_type: "morning",
      start_time: "09:00",
      end_time: "17:00",
      days_of_week: [1,2,3,4,5],
      is_default: true  ← KEY FIELD
    }
    ↓
Backend: ShiftListCreateView.perform_create()
    ↓
1. shift = serializer.save()
2. if shift.is_default:
3.   _apply_default_shift_to_all(shift, 90)
    ↓
_apply_default_shift_to_all():
    ↓
1. Get all active employees
2. Loop through next 90 days
3. For each day:
   - Convert day-of-week to our format
   - Check if shift is active on this day
   - Skip if assignment already exists
   - Create ShiftAssignment record
4. Bulk create all assignments
    ↓
Backend responds: shift data + assignments created
    ↓
Frontend: refreshes assignments
    ↓
UI updates: gold badge + assignments visible
```

### Editing to Enable Default

```
User clicks "Edit" on existing shift
    ↓
Toggles "Default" ON (was OFF)
    ↓
Clicks "Update Shift"
    ↓
Frontend: updateShift() called
    ↓
PATCH /api/v1/hr/shifts/:id/
    {
      is_default: true
    }
    ↓
Backend: ShiftDetailView.perform_update()
    ↓
1. was_default = instance.is_default  # False
2. shift = serializer.save()
3. if shift.is_default and not was_default:
4.   _apply_default_shift_to_all(shift, 90)
    ↓
Same assignment creation as above
    ↓
Frontend refreshes assignments
    ↓
UI updates
```

---

## 🧪 Testing Checklist

### Backend Tests

- [ ] Migrations applied (`migrate` command succeeds)
- [ ] `is_default` field exists in Shift model
- [ ] `_apply_default_shift_to_all` function exists in views
- [ ] Can create shift with `is_default=True` via Django shell
- [ ] Assignments are created after shift is saved
- [ ] Assignments respect `days_of_week` configuration
- [ ] No duplicate assignments created
- [ ] Sunday (day 0) is skipped if not selected

### Frontend Tests

- [ ] No console errors on page load
- [ ] Shift form shows "Default Shift" toggle
- [ ] Toggle has gold accent color when ON
- [ ] Info box appears when toggle is ON
- [ ] Can create shift with Default ON
- [ ] Gold badge appears after save
- [ ] Weekly Schedule shows new assignments
- [ ] Can edit shift and toggle Default ON/OFF
- [ ] Badge updates when Default changes

### Integration Tests

- [ ] Create shift with Default ON → 90 days assigned to all employees
- [ ] Edit shift toggle Default OFF → badge removed (assignments stay)
- [ ] Edit shift toggle Default ON → assignments created
- [ ] Create employee → gets default shifts automatically (from previous feature)
- [ ] All Assignments tab shows correct total count

---

## 🎯 Expected Results

### For 10 Employees, Mon-Fri Default Shift

**Expected assignments created:**
- 10 employees × ~65 weekdays in 90 days = **~650 assignments**

### For 10 Employees, Saturday Default Shift

**Expected assignments created:**
- 10 employees × ~13 Saturdays in 90 days = **~130 assignments**

### For 10 Employees, 7-Day Default Shift

**Expected assignments created:**
- 10 employees × 90 days = **900 assignments**

---

## 💡 Pro Tips

### Tip 1: Start With Test Shift
Before marking real shifts as default:
1. Create "Test Default Shift"
2. Toggle Default ON
3. Verify assignments created correctly
4. Delete test shift + assignments
5. Then mark real shift as default

### Tip 2: Monitor Assignment Count
After creating default shift:
```bash
python manage.py shell -c "from hr.models import ShiftAssignment; print(f'Total assignments: {ShiftAssignment.objects.count()}')"
```

### Tip 3: Bulk Delete If Needed
If you need to clean up test assignments:
```python
from hr.models import ShiftAssignment, Shift

test_shift = Shift.objects.get(name="Test Default Shift")
count = ShiftAssignment.objects.filter(shift=test_shift).count()
print(f"Will delete {count} assignments")

ShiftAssignment.objects.filter(shift=test_shift).delete()
print("Deleted")
```

### Tip 4: Check Assignment Status
Verify all created assignments are "scheduled":
```python
from hr.models import ShiftAssignment
from django.db.models import Count

statuses = ShiftAssignment.objects.values('status').annotate(count=Count('id'))
for s in statuses:
    print(f"{s['status']}: {s['count']} assignments")
```

---

## 📞 Still Having Issues?

### Check These Files

1. **Backend Model:**
   `backend/hr/models.py` line ~290
   - Shift model should have `is_default = models.BooleanField(...)`

2. **Backend Views:**
   `backend/hr/views.py` line ~365
   - Should have `_apply_default_shift_to_all()` function
   - `ShiftListCreateView.perform_create()` should call it
   - `ShiftDetailView.perform_update()` should call it

3. **Backend Serializer:**
   `backend/hr/serializers.py` line ~390
   - `ShiftSerializer` fields should include `'is_default'`

4. **Frontend Type:**
   `src/types/hr.ts` line ~226
   - `Shift` interface should have `isDefault: boolean`

5. **Frontend Context:**
   `src/context/HRContext.tsx` line ~400
   - `mapShift()` should read `is_default`
   - `addShift()` should send `is_default`
   - `updateShift()` should send `is_default`

6. **Frontend UI:**
   `src/pages/hr/HRShifts.tsx` line ~75
   - `ShiftForm` should have `isDefault` toggle
   - `ShiftCard` should show default badge

---

## ✅ Quick Verification Script

Run this to verify everything is set up:

```bash
cd backend
python manage.py shell << 'EOF'
from hr.models import Shift, ShiftAssignment, Employee, HRConfiguration
from hr.views import _apply_default_shift_to_all

print("=" * 60)
print("DEFAULT SHIFT FEATURE — VERIFICATION")
print("=" * 60)

# Check migration
print("\n1. Checking Shift model has is_default field...")
has_field = any(f.name == 'is_default' for f in Shift._meta.get_fields())
print(f"   ✓ is_default field exists: {has_field}")

# Check HRConfiguration
print("\n2. Checking HRConfiguration has default shift fields...")
has_cfg = any(f.name == 'default_weekday_shift' for f in HRConfiguration._meta.get_fields())
print(f"   ✓ default_weekday_shift field exists: {has_cfg}")

# Check function exists
print("\n3. Checking backend has auto-assign function...")
print(f"   ✓ _apply_default_shift_to_all function exists: {callable(_apply_default_shift_to_all)}")

# Check employee count
emp_count = Employee.objects.filter(status__in=['active', 'on_leave', 'probation']).count()
print(f"\n4. Active employees: {emp_count}")

# Check existing shifts
shift_count = Shift.objects.count()
default_count = Shift.objects.filter(is_default=True).count()
print(f"\n5. Total shifts: {shift_count}")
print(f"   Default shifts: {default_count}")

# Check assignments
assign_count = ShiftAssignment.objects.count()
print(f"\n6. Total shift assignments: {assign_count}")

print("\n" + "=" * 60)
print("✅ Verification complete!")
print("=" * 60)
EOF
```

Expected output:
```
============================================================
DEFAULT SHIFT FEATURE — VERIFICATION
============================================================

1. Checking Shift model has is_default field...
   ✓ is_default field exists: True

2. Checking HRConfiguration has default shift fields...
   ✓ default_weekday_shift field exists: True

3. Checking backend has auto-assign function...
   ✓ _apply_default_shift_to_all function exists: True

4. Active employees: 5

5. Total shifts: 5
   Default shifts: 0

6. Total shift assignments: 0

============================================================
✅ Verification complete!
============================================================
```

---

**Status:** Setup instructions complete  
**Next Step:** Run migrations, then test creating a default shift  
**Documentation:** See `DEFAULT_SHIFT_FEATURE.md` for full feature guide
