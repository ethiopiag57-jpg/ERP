# Testing Checklist - Excel Payroll Export

## 🎯 Pre-Testing Setup

### 1. Verify Servers Running
- [ ] Backend running on http://localhost:8000
  ```bash
  cd backend
  python manage.py runserver
  ```
- [ ] Frontend running on http://localhost:5173
  ```bash
  npm run dev
  ```

### 2. Login
- [ ] Navigate to http://localhost:5173/admin/login
- [ ] Login as **Admin** or **HR Manager**
  - Username: `admin` / Password: (your admin password)
  - OR Username: `hr_manager` / Password: (your password)

---

## 📋 Test Sequence

### Test 1: AdminDashboard Fix
**Purpose:** Verify the useBooking error is fixed

**Steps:**
1. [ ] Navigate to `/admin` dashboard
2. [ ] Page loads without errors
3. [ ] Check browser console (F12 → Console) - should be clean
4. [ ] Verify statistics display:
   - [ ] Total Bookings count
   - [ ] Total Guests count
   - [ ] Total Revenue
5. [ ] Check "Today's Arrivals" section loads
6. [ ] Check "Recent Bookings" table populates

**Expected Result:** ✅ Dashboard loads completely without "useBooking" error

**If Failed:** 
- Clear browser cache (Ctrl+Shift+Delete)
- Hard reload (Ctrl+F5)
- Check console for other errors

---

### Test 2: Navigate to Payroll
**Purpose:** Access the payroll module

**Steps:**
1. [ ] From Admin sidebar, locate "Human Resources" section
2. [ ] Click "Payroll" link
3. [ ] Payroll page loads with tabs:
   - [ ] Payroll Runs
   - [ ] Configuration

**Expected Result:** ✅ Payroll page loads with July 2026 run visible

---

### Test 3: View Payroll Run Details
**Purpose:** Access payroll run detail page

**Steps:**
1. [ ] Click "Payroll Runs" tab (if not already selected)
2. [ ] See list of payroll runs
3. [ ] Click on "2026-07" run (July 2026)
4. [ ] Payroll detail page opens showing:
   - [ ] Status badge (Draft/Approved/Paid)
   - [ ] Month: 2026-07
   - [ ] Number of employees
   - [ ] Total amounts
5. [ ] Scroll down to see payslips table

**Expected Result:** ✅ Detail page shows 5 employees with payslips

---

### Test 4: Process Payroll (if Draft)
**Purpose:** Generate/regenerate payslips

**Steps:**
1. [ ] If status is "Draft", click **"Process Payroll"** button
2. [ ] Wait for processing (2-5 seconds)
3. [ ] Success message appears
4. [ ] Payslips table populates with data
5. [ ] Each employee row shows:
   - [ ] Basic Salary
   - [ ] Allowances
   - [ ] Gross Income
   - [ ] Deductions
   - [ ] Net Pay

**Expected Result:** ✅ Payslips generated successfully

**If Failed:**
- Check backend console for errors
- Verify employees exist: `python manage.py shell` → `Employee.objects.count()`
- Re-run seed: `python manage.py seed_payroll_demo`

---

### Test 5: Approve Payroll
**Purpose:** Move payroll to approved status

**Steps:**
1. [ ] Click **"Approve"** button (blue button)
2. [ ] Status changes to "Approved"
3. [ ] New buttons appear:
   - [ ] Excel Report (green)
   - [ ] Bank CSV (blue)
   - [ ] Finalize (Endo Mon) (emerald)

**Expected Result:** ✅ Payroll approved, export buttons visible

---

### Test 6: Excel Export - Main Test
**Purpose:** Download comprehensive Excel report

**Steps:**
1. [ ] Click **"Excel Report"** button (green button with FaFileExcel icon)
2. [ ] Browser downloads file: `payroll_detailed_2026-07.xlsx`
3. [ ] Check Downloads folder - file should be ~30-100 KB
4. [ ] Open file in Microsoft Excel or LibreOffice Calc

**Expected Result:** ✅ File downloads and opens without errors

**If Failed:**
- **HTTP 500:** Check backend console for Python error
- **HTTP 401:** Log out and log back in
- **No download:** Check browser's download settings
- **File size 0:** Backend error occurred, check logs

---

### Test 7: Verify Excel Content - Sheet 1 (Summary)
**Purpose:** Verify Summary sheet data

**Steps:**
1. [ ] Sheet "Summary" is active/selected
2. [ ] Row 1: Title "PAYROLL SUMMARY - 2026-07"
3. [ ] Verify data:
   - [ ] Month: 2026-07
   - [ ] Status: DRAFT or APPROVED
   - [ ] Number of Employees: 5
   - [ ] Total Gross Income: ~93,540.58
   - [ ] Total Net Pay: ~68,809.11
   - [ ] Processed: (timestamp exists)
4. [ ] Currency values show ETB format (e.g., 93,540.58)
5. [ ] Blue title formatting applied

**Expected Result:** ✅ Summary data matches backend totals

---

### Test 8: Verify Excel Content - Sheet 2 (Payslips Detail)
**Purpose:** Verify detailed payslip data

**Steps:**
1. [ ] Click on "Payslips Detail" sheet tab
2. [ ] Verify headers (row 1):
   - [ ] Blue background, white text
   - [ ] All 20 columns present
3. [ ] Verify data rows (5 employees):
   - [ ] Row 2-6: Employee data
4. [ ] Check first employee (row 2):
   - [ ] S/No: 1
   - [ ] Employee ID: (e.g., EMP001)
   - [ ] Full Name: (employee name)
   - [ ] Department: (e.g., Front Office)
   - [ ] Basic Salary: (amount with 2 decimals)
   - [ ] Housing/Transport/Meals allowances: (calculated amounts)
   - [ ] Gross Income: (sum of earnings)
   - [ ] Deductions: (tax, pension, etc.)
   - [ ] Net Pay: (final amount)
   - [ ] Attendance columns: (days present, absent, late, OT)
5. [ ] Verify currency formatting (columns 6-16)
6. [ ] Check borders on all cells
7. [ ] Verify column widths are readable

**Expected Result:** ✅ All 5 employees with complete data

---

### Test 9: Verify Excel Content - Sheet 3 (Allowances)
**Purpose:** Verify allowances breakdown

**Steps:**
1. [ ] Click on "Allowances" sheet tab
2. [ ] Verify headers
3. [ ] Count rows: Should have 15 rows (5 employees × 3 allowances)
4. [ ] Check each employee has:
   - [ ] Housing Allowance (20% of basic)
   - [ ] Transport Allowance (10% of basic)
   - [ ] Meals Allowance (5% of basic)
5. [ ] Verify "Is Taxable" column shows Yes/No
6. [ ] Check amounts are in ETB format

**Expected Result:** ✅ 15 rows total, 3 allowances per employee

---

### Test 10: Verify Excel Content - Sheet 4 (Attendance)
**Purpose:** Verify attendance summary

**Steps:**
1. [ ] Click on "Attendance" sheet tab
2. [ ] Verify 5 employee rows (one per employee)
3. [ ] Check attendance data:
   - [ ] Days Present: (15-23 range)
   - [ ] Days Absent: (0-6 range)
   - [ ] Late Count: (0-10 range)
   - [ ] Overtime Hours: (0-10 range)
4. [ ] Verify deduction columns exist
5. [ ] Check OT Payment amounts

**Expected Result:** ✅ Realistic attendance data per employee

---

### Test 11: Verify Excel Content - Sheet 5 (Bank Transfer)
**Purpose:** Verify bank transfer list

**Steps:**
1. [ ] Click on "Bank Transfer" sheet tab
2. [ ] Verify all 5 employees listed
3. [ ] Check critical columns:
   - [ ] Account Number: (employee bank account)
   - [ ] Bank Code: (CBE, Dashen, Awash, etc.)
   - [ ] Branch: (branch name)
   - [ ] Net Pay: (exact net pay amount)
   - [ ] Month: 2026-07
4. [ ] Verify format is ready for banking portal
5. [ ] Check net pay matches Sheet 2 (Payslips Detail)

**Expected Result:** ✅ Bank transfer list ready for upload

**Note:** If bank details are empty, employees need bank info added

---

### Test 12: Verify Excel Content - Sheet 6 (Tax & Pension)
**Purpose:** Verify tax and pension breakdown

**Steps:**
1. [ ] Click on "Tax & Pension" sheet tab
2. [ ] Verify 5 employee rows
3. [ ] Check tax calculations:
   - [ ] Taxable Income: (gross - non-taxable allowances)
   - [ ] Income Tax: (progressive tax amount)
   - [ ] Tax Rate %: (calculated percentage)
4. [ ] Check pension columns:
   - [ ] Pension Employee (7%): (7% of gross)
   - [ ] Pension Employer (11%): (11% of gross)
   - [ ] Total Pension: (sum of both)
5. [ ] Verify all amounts formatted as currency

**Expected Result:** ✅ Tax and pension data accurate

---

### Test 13: Bank CSV Export (Existing Feature)
**Purpose:** Verify CSV export still works

**Steps:**
1. [ ] Click **"Bank CSV"** button (blue button)
2. [ ] File downloads: `bank_transfer_2026-07.csv`
3. [ ] Open CSV in text editor or Excel
4. [ ] Verify columns:
   - [ ] S/No, Full Name, Employee ID, Department
   - [ ] Bank Code, Account Number, Branch
   - [ ] Net Pay, Month
5. [ ] Verify 5 employee rows + 1 header row = 6 total

**Expected Result:** ✅ CSV downloads and contains bank data

---

### Test 14: Finalize Payroll (Endo Mon)
**Purpose:** Mark payroll as paid

**Steps:**
1. [ ] Click **"Finalize (Endo Mon)"** button (emerald button)
2. [ ] Confirmation modal appears (if implemented)
3. [ ] Confirm finalization
4. [ ] Status changes to "Paid"
5. [ ] Buttons change to bordered style
6. [ ] Excel Report and Bank CSV still downloadable

**Expected Result:** ✅ Payroll finalized, status = Paid

---

### Test 15: Re-download Excel from Paid Payroll
**Purpose:** Verify exports work for finalized payroll

**Steps:**
1. [ ] With status = "Paid", click **"Excel Report"** (bordered button)
2. [ ] File downloads again
3. [ ] Open and verify content same as before
4. [ ] All 6 sheets still populated

**Expected Result:** ✅ Excel export works for paid payroll

---

## 🔍 Edge Case Testing

### Test 16: Empty Payroll Run
**Purpose:** Test behavior with no payslips

**Steps:**
1. [ ] Create new payroll run for different month
2. [ ] Don't process it (leave as draft with 0 payslips)
3. [ ] Try to click Excel Report
4. [ ] Check behavior

**Expected Result:** Either button is disabled OR export shows 0 employees

---

### Test 17: Different Months
**Purpose:** Test multiple payroll runs

**Steps:**
1. [ ] Run `python manage.py seed_payroll_demo --month 2026-08`
2. [ ] Navigate to August 2026 payroll
3. [ ] Process and approve
4. [ ] Download Excel
5. [ ] Verify filename: `payroll_detailed_2026-08.xlsx`

**Expected Result:** ✅ Multiple months work independently

---

### Test 18: Authentication Timeout
**Purpose:** Test 401 error handling

**Steps:**
1. [ ] Leave page open for 30+ minutes
2. [ ] Try to download Excel
3. [ ] Should get "Not authenticated" error
4. [ ] Log out and log back in
5. [ ] Try download again

**Expected Result:** ✅ Error message shown, re-login fixes it

---

## ✅ Final Checklist

### All Tests Passed
- [ ] AdminDashboard loads without errors
- [ ] Payroll module accessible
- [ ] Excel file downloads
- [ ] Excel file opens in Excel/LibreOffice
- [ ] All 6 sheets present
- [ ] Summary data accurate
- [ ] Payslips detail complete (20 columns)
- [ ] Allowances breakdown correct (3 per employee)
- [ ] Attendance data populated
- [ ] Bank transfer list ready
- [ ] Tax & pension calculations accurate
- [ ] CSV export still works
- [ ] Finalize process works
- [ ] Export works from paid payroll

### Known Issues Documented
- [ ] 401 authentication errors (solution: re-login)
- [ ] Absent/Late deductions show 0 (not stored in model)

### Documentation Complete
- [ ] EXCEL_PAYROLL_EXPORT_GUIDE.md
- [ ] PAYROLL_FIXES_SUMMARY.md
- [ ] SESSION_SUMMARY.md
- [ ] TESTING_CHECKLIST.md (this file)

---

## 📊 Test Results Summary

**Date Tested:** _________________  
**Tested By:** _________________  
**Browser:** _________________  
**OS:** Windows / Mac / Linux  

| Test # | Test Name | Status | Notes |
|--------|-----------|--------|-------|
| 1 | AdminDashboard Fix | ☐ Pass ☐ Fail | |
| 2 | Navigate to Payroll | ☐ Pass ☐ Fail | |
| 3 | View Payroll Details | ☐ Pass ☐ Fail | |
| 4 | Process Payroll | ☐ Pass ☐ Fail | |
| 5 | Approve Payroll | ☐ Pass ☐ Fail | |
| 6 | Excel Export Download | ☐ Pass ☐ Fail | |
| 7 | Sheet 1 - Summary | ☐ Pass ☐ Fail | |
| 8 | Sheet 2 - Payslips | ☐ Pass ☐ Fail | |
| 9 | Sheet 3 - Allowances | ☐ Pass ☐ Fail | |
| 10 | Sheet 4 - Attendance | ☐ Pass ☐ Fail | |
| 11 | Sheet 5 - Bank Transfer | ☐ Pass ☐ Fail | |
| 12 | Sheet 6 - Tax & Pension | ☐ Pass ☐ Fail | |
| 13 | Bank CSV Export | ☐ Pass ☐ Fail | |
| 14 | Finalize Payroll | ☐ Pass ☐ Fail | |
| 15 | Re-download Excel | ☐ Pass ☐ Fail | |

**Overall Result:** ☐ PASS ☐ FAIL  
**Ready for Production:** ☐ YES ☐ NO

---

**Notes:**
_________________________________________
_________________________________________
_________________________________________
_________________________________________

---

**Sign-off:**

Tester: _________________ Date: _________  
HR Manager: _________________ Date: _________  
IT Admin: _________________ Date: _________
