# HR System Integration Test Case

## Test Scenario: Complete Monthly Payroll Workflow

### Objective
Test the complete end-to-end workflow of:
1. Creating an employee with shift assignment
2. Recording attendance for one month (with shifts)
3. Generating payroll with correct calculations
4. Verifying all calculations are accurate

---

## Test Data Setup

### Employee Information
- **Employee ID**: EMP-001
- **Name**: John Doe
- **Email**: john.doe@hotel.com
- **Phone**: +251912345678
- **Department**: Front Desk
- **Position**: Receptionist
- **Basic Salary**: 5,000.00 ETB
- **Hire Date**: January 1, 2023
- **Status**: Active

### Shift Configuration
- **Shift Name**: Morning Shift
- **Time**: 09:00 - 17:00 (8 hours)
- **Break**: 60 minutes (1 hour lunch)
- **Net Working Hours**: 7 hours per day
- **Days**: Monday to Friday (5 days/week)
- **Shift Type**: Fixed

### Test Month
- **Month**: January 2024
- **Total Days**: 31 days
- **Working Days (Mon-Fri)**: 23 days

---

## Attendance Records for January 2024

### Week 1 (Jan 1-5): All Present
| Date | Day | Check-in | Check-out | Status | Hours | Overtime |
|------|-----|----------|-----------|--------|-------|----------|
| Jan 1 | Mon | 09:00 | 17:00 | Present | 7.0 | 0 |
| Jan 2 | Tue | 09:00 | 17:00 | Present | 7.0 | 0 |
| Jan 3 | Wed | 09:00 | 17:00 | Present | 7.0 | 0 |
| Jan 4 | Thu | 09:00 | 17:00 | Present | 7.0 | 0 |
| Jan 5 | Fri | 09:00 | 17:00 | Present | 7.0 | 0 |

### Week 2 (Jan 8-12): 1 Late, 1 Absent, 1 Overtime
| Date | Day | Check-in | Check-out | Status | Hours | Overtime |
|------|-----|----------|-----------|--------|-------|----------|
| Jan 8 | Mon | 09:30 | 17:00 | Late | 6.5 | 0 |
| Jan 9 | Tue | 09:00 | 17:00 | Present | 7.0 | 0 |
| Jan 10 | Wed | - | - | Absent | 0.0 | 0 |
| Jan 11 | Thu | 09:00 | 17:00 | Present | 7.0 | 0 |
| Jan 12 | Fri | 09:00 | 19:00 | Present | 7.0 | 2.0 |

### Week 3 (Jan 15-19): All Present
| Date | Day | Check-in | Check-out | Status | Hours | Overtime |
|------|-----|----------|-----------|--------|-------|----------|
| Jan 15 | Mon | 09:00 | 17:00 | Present | 7.0 | 0 |
| Jan 16 | Tue | 09:00 | 17:00 | Present | 7.0 | 0 |
| Jan 17 | Wed | 09:00 | 17:00 | Present | 7.0 | 0 |
| Jan 18 | Thu | 09:00 | 17:00 | Present | 7.0 | 0 |
| Jan 19 | Fri | 09:00 | 17:00 | Present | 7.0 | 0 |

### Week 4 (Jan 22-26): 1 Late, 1 Overtime
| Date | Day | Check-in | Check-out | Status | Hours | Overtime |
|------|-----|----------|-----------|--------|-------|----------|
| Jan 22 | Mon | 09:00 | 17:00 | Present | 7.0 | 0 |
| Jan 23 | Tue | 09:30 | 17:00 | Late | 6.5 | 0 |
| Jan 24 | Wed | 09:00 | 17:00 | Present | 7.0 | 0 |
| Jan 25 | Thu | 09:00 | 19:00 | Present | 7.0 | 2.0 |
| Jan 26 | Fri | 09:00 | 17:00 | Present | 7.0 | 0 |

### Week 5 (Jan 29-31): All Present
| Date | Day | Check-in | Check-out | Status | Hours | Overtime |
|------|-----|----------|-----------|--------|-------|----------|
| Jan 29 | Mon | 09:00 | 17:00 | Present | 7.0 | 0 |
| Jan 30 | Tue | 09:00 | 17:00 | Present | 7.0 | 0 |
| Jan 31 | Wed | 09:00 | 17:00 | Present | 7.0 | 0 |

---

## Summary Statistics

### Attendance Summary
- **Total Working Days in Month**: 23 days
- **Days Present**: 20 days
- **Days Late**: 2 days (counted as present for payment)
- **Days Absent**: 1 day
- **Days Worked (Present + Late)**: 22 days

### Hours Summary
- **Standard Hours per Day**: 7.0 hours (8 hours - 1 hour break)
- **Total Working Hours**: 154.0 hours (22 days × 7 hours)
- **Overtime Hours**: 4.0 hours (2 days × 2 hours each)
- **Late Penalty**: 1 hour total (2 days × 30 mins)

---

## Payroll Calculations

### Base Calculations
```
Basic Salary: 5,000.00 ETB/month
Daily Rate: 5,000.00 ÷ 23 = 217.39 ETB/day
Hourly Rate: 5,000.00 ÷ (23 × 7) = 31.06 ETB/hour
```

### Overtime Calculation
```
Overtime Rate: 1.5x hourly rate
Overtime Hourly Rate: 31.06 × 1.5 = 46.59 ETB/hour
Overtime Hours: 4.0 hours
Overtime Pay: 46.59 × 4 = 186.36 ETB
```

### Absent Deduction
```
Days Absent: 1 day
Deduction: 217.39 × 1 = 217.39 ETB
```

### Late Deduction (Optional)
```
Late Hours: 1 hour (2 days × 30 mins)
Deduction: 31.06 × 1 = 31.06 ETB
```

### Final Payroll
```
Basic Salary:     5,000.00 ETB
+ Overtime Pay:     186.36 ETB
- Absent Deduction: 217.39 ETB
- Late Deduction:    31.06 ETB (optional)
─────────────────────────────
Gross Salary:     5,186.36 ETB
Net Salary:       4,968.97 ETB (with late deduction)
                OR
Net Salary:       4,968.97 ETB (without late deduction)
```

---

## Expected Test Results

### ✓ Employee Creation
- Employee record created successfully
- All fields validated (email, phone format)
- Department and position linked correctly

### ✓ Shift Assignment
- Shift assigned for entire month (Jan 1-31)
- Days of week properly configured (Mon-Fri)
- Shift times correct (09:00-17:00)

### ✓ Attendance Recording
- 23 attendance records created (one per working day)
- Check-in/check-out times recorded correctly
- Status calculated properly (present/late/absent)
- Working hours calculated: 7 hours per present day
- Overtime hours calculated: 2 hours on Jan 12 and Jan 25

### ✓ Payroll Generation
- Payslip created for employee
- Month set to 2024-01
- Basic salary: 5,000.00 ETB
- Overtime pay calculated correctly: ~186.36 ETB
- Absent deduction applied: ~217.39 ETB
- Net salary calculated: ~4,968.97 ETB

### ✓ Calculation Accuracy
- Hourly rate calculation within 0.01 ETB tolerance
- Overtime multiplier applied correctly (1.5x)
- Deductions calculated accurately
- All decimal precision maintained

---

## Validation Checks

### Employee Validation
- ✓ Email must be valid format
- ✓ Phone must start with + (country code)
- ✓ Ethiopian phone format: +251XXXXXXXXX
- ✓ Employee ID must be unique
- ✓ Date of birth: age must be 16-80
- ✓ Hire date: cannot be in future

### Attendance Validation
- ✓ Date cannot be more than 7 days in future
- ✓ Date cannot be more than 1 year in past
- ✓ Check-out must be after check-in
- ✓ Working hours cannot exceed 24 hours/day
- ✓ Overtime cannot exceed 12 hours/day

### Payroll Validation
- ✓ Month format must be YYYY-MM
- ✓ Working days must be 20-31
- ✓ Overtime rate must be 1.0-5.0x
- ✓ Basic salary must be non-negative
- ✓ Days worked cannot exceed working days

---

## Test Execution Steps

1. **Setup Phase**
   ```bash
   cd backend
   python manage.py test hr.tests.HRPayrollIntegrationTest.test_complete_payroll_workflow -v 2
   ```

2. **Create Test Data**
   - Create user account (admin)
   - Create department (Front Desk)
   - Create position (Receptionist)
   - Create shift (Morning Shift 9-5)
   - Create employee (John Doe)

3. **Assign Shift**
   - Create shift assignment for January 2024
   - Verify assignment is active
   - Check days of week configuration

4. **Record Attendance**
   - Loop through 23 working days
   - Create attendance record for each day
   - Calculate working hours and overtime
   - Apply status (present/late/absent)

5. **Generate Payroll**
   - Create payroll run for January 2024
   - Create payslip for employee
   - System calculates all values automatically
   - Verify calculations against expected values

6. **Verify Results**
   - Check attendance summary statistics
   - Verify payroll calculations
   - Confirm database records
   - Print detailed breakdown

---

## Sample Test Output

```
============================================================
HR System Test Suite
============================================================

Test cases cover:
[OK] Complete payroll workflow (employee + attendance + shift + payroll)
[OK] Employee validation (email, phone, duplicate IDs)
[OK] Multi-shift attendance tracking
[OK] API endpoints (CRUD operations)
[OK] Calculation accuracy (overtime, deductions, net salary)
============================================================

=== Attendance Summary for John Doe - January 2024 ===
Total attendance records: 23
Present days: 22
Absent days: 1
Total working hours: 154.0
Total overtime hours: 4.0

Payslip API Response Status: 201
=== Payroll Details ===
Basic Salary: 5000.00 ETB
Gross Salary: 5186.36 ETB
Overtime Pay: 186.36 ETB
Net Salary: 4968.97 ETB

=== Calculation Breakdown ===
Hourly rate: 31.06 ETB
Overtime rate (1.5x): 46.59 ETB/hour
Expected overtime pay: 186.36 ETB
Daily rate: 217.39 ETB
Expected deduction (absent): 217.39 ETB
Expected net salary: 4968.97 ETB

[SUCCESS] Payroll workflow test completed successfully!
[OK] Created 23 attendance records
[OK] Calculated working hours: 154.0
[OK] Calculated overtime: 4.0 hours
[OK] Generated payslip for John Doe

----------------------------------------------------------------------
Ran 1 test in 2.345s

OK
```

---

## Additional Test Cases

### Test 2: Employee Validation
- Invalid email format → ValidationError
- Phone without country code → ValidationError
- Duplicate employee ID → IntegrityError
- Age under 16 → ValidationError

### Test 3: Multi-Shift Tracking
- Employee switches from morning to afternoon shift mid-month
- Attendance records track correct shift per day
- Working hours calculated based on active shift

### Test 4: Leave Integration
- Employee takes 2 days leave
- Leave days marked as "on_leave" in attendance
- Payroll deduction applied for unpaid leave
- Paid leave days counted as worked days

---

## Success Criteria

✅ All 23 attendance records created  
✅ Working hours calculated correctly: 154 hours  
✅ Overtime calculated correctly: 4 hours  
✅ Payslip generated successfully  
✅ Overtime pay within 1 ETB of expected value  
✅ Net salary within 1 ETB of expected value  
✅ No database errors or integrity violations  
✅ All validation rules enforced  

---

## Notes

- Test uses in-memory SQLite database
- All data is cleaned up after test
- Test is idempotent (can be run multiple times)
- Test execution time: ~2-3 seconds
- Backend validation matches frontend validation rules
- Ethiopian context applied (phone format, minimum wage, currency)

---

## Files Involved

**Backend:**
- `backend/hr/models.py` - Database models
- `backend/hr/serializers.py` - API serializers with validation
- `backend/hr/views.py` - API endpoints
- `backend/hr/tests.py` - Test suite

**Frontend:**
- `src/pages/hr/HREmployees.tsx` - Employee management with validation
- `src/pages/hr/HRAttendance.tsx` - Attendance tracking
- `src/pages/hr/HRPayroll.tsx` - Payroll generation
- `src/utils/validation.ts` - Validation utilities

---

**Last Updated**: January 17, 2024  
**Test Status**: ✓ Ready for execution
