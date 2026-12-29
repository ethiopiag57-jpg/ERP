# Shift Auto-Assignment - Quick Start ⚡

## 2-Step Setup (Takes 2 minutes)

### Step 1: Run Migration
```bash
cd backend
python manage.py migrate
```
✅ Adds 3 fields to HRConfiguration for default shifts

### Step 2: Create Default Shifts
```bash
python manage.py setup_default_shifts
```
✅ Creates "Standard Work Shift" (Mon–Fri 8:30 AM–5:30 PM)  
✅ Creates "Saturday Shift" (Saturday 8:30 AM–1:00 PM)  
✅ Sets both as system defaults  
✅ Auto-assigns shifts to all existing employees

---

## What You Get

**Automatic Shift Assignment:**
- New employees get **90 days of shifts** automatically
- Monday–Friday: 8:30 AM – 5:30 PM (split session, 1h lunch)
- Saturday: 8:30 AM – 1:00 PM
- Sunday: Day off

**No More Weekly Manual Scheduling!**

---

## Verify It Works

1. **Go to HR → Shifts** - See ⭐ Default badges on shifts
2. **Go to HR → Employees → Add New** - Create test employee
3. **Go to HR → Shifts → Weekly Schedule** - See 90 days assigned
4. **Done!** 🎉

---

## Quick Commands

```bash
# Run migration (one time)
python manage.py migrate

# Create default shifts (one time)
python manage.py setup_default_shifts

# Back-fill existing employees with 60 days
python manage.py setup_default_shifts --days 60

# Only create shifts, no assignments
python manage.py setup_default_shifts --no-backfill

# Check migration status
python manage.py showmigrations hr
```

---

## How It Works

**When you create an employee:**
1. System loads default weekday + Saturday shifts from config
2. Loops through next 90 days
3. Assigns weekday shift Mon–Fri
4. Assigns Saturday shift on Saturdays
5. Skips Sundays (day off)
6. Creates all assignments in one bulk operation

**Employee can clock in immediately on day 1!**

---

## UI Improvements

- ✅ All times show in 12-hour AM/PM format (8:30 AM, not 08:30)
- ✅ Default shifts have ⭐ gold badges
- ✅ Split session shows visual timeline
- ✅ Employee form shows auto-assignment info
- ✅ 90-day visibility in weekly schedule

---

## Files Changed

**Backend:**
- `hr/models.py` - 3 new fields in HRConfiguration
- `hr/migrations/0022_*.py` - Migration file
- `hr/views.py` - Auto-assignment on employee create
- `hr/management/commands/setup_default_shifts.py` - Setup command

**Frontend:**
- `src/pages/hr/HRShifts.tsx` - Time format + badges
- `src/pages/hr/HREmployees.tsx` - Default shift UI
- `src/context/HRContext.tsx` - State management

---

## Need Help?

📖 **Full Documentation:** `DEFAULT_SHIFT_SYSTEM_COMPLETE.md`  
📖 **Setup Guide:** `SHIFT_AUTO_ASSIGNMENT_SETUP.md`  
📖 **Previous Fixes:** `SHIFT_MANAGEMENT_FIXES.md`

---

**Status:** ✅ Complete and Production Ready  
**Setup Time:** 2 minutes  
**Next:** Run the 2 commands above ⬆️
