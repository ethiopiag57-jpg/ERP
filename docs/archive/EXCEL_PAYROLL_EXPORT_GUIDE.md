# Excel Payroll Export - Complete Guide

## 🎯 Overview

The comprehensive Excel payroll export feature generates a detailed, multi-sheet Excel workbook containing all payroll information for a complete audit trail and financial reporting.

## 📊 Excel Report Structure

The exported Excel file contains **6 sheets**, each focused on a specific aspect of the payroll:

### Sheet 1: Summary
**Purpose:** High-level overview of the entire payroll run

**Contents:**
- Month and status
- Total number of employees
- **Financial Totals:**
  - Total Gross Income (sum of all earnings)
  - Total Income Tax (total tax deducted)
  - Total Employee Pension (7% contributions)
  - Total Employer Pension (11% contributions)
  - Total Net Pay (actual amount to be paid)
- Processing timestamp

**Use Case:** Quick reference for management, board reports, financial summaries

---

### Sheet 2: Payslips Detail
**Purpose:** Complete breakdown of each employee's payslip

**Columns:**
1. **S/No** - Sequential number
2. **Employee ID** - Unique employee identifier
3. **Full Name** - Employee name
4. **Department** - Employee's department
5. **Position** - Job title
6. **Basic Salary** - Base monthly salary
7. **Housing Allowance** - Housing benefit (20% of basic)
8. **Transport Allowance** - Transport benefit (10% of basic)
9. **Meals Allowance** - Meals benefit (5% of basic)
10. **Other Allowances** - Additional allowances
11. **Gross Income** - Total earnings before deductions
12. **Income Tax** - Ethiopian progressive tax
13. **Pension (7%)** - Employee pension contribution
14. **Other Deductions** - Loans, advances, etc.
15. **Total Deductions** - Sum of all deductions
16. **Net Pay** - Final take-home pay
17. **Days Present** - Actual working days
18. **Days Absent** - Absent days
19. **Late Count** - Number of late arrivals
20. **OT Hours** - Total overtime hours

**Use Case:** Detailed payroll review, employee queries, payroll reconciliation

**Features:**
- ✅ Currency formatting for all monetary values
- ✅ Center-aligned ID and attendance columns
- ✅ Bordered cells for professional appearance
- ✅ Auto-width columns for readability

---

### Sheet 3: Allowances
**Purpose:** Detailed breakdown of all employee allowances

**Columns:**
1. **S/No**
2. **Employee ID**
3. **Full Name**
4. **Allowance Type** - Housing, Transport, Meals, etc.
5. **Amount (ETB)** - Allowance amount
6. **Is Taxable** - Yes/No indicator

**Use Case:** 
- Allowance audits
- Tax reporting (separate taxable vs non-taxable)
- Employee benefit reviews
- Compliance verification

**Note:** Each employee will have multiple rows (one per allowance type)

---

### Sheet 4: Attendance
**Purpose:** Attendance summary affecting payroll calculations

**Columns:**
1. **S/No**
2. **Employee ID**
3. **Full Name**
4. **Department**
5. **Days Present** - Counted from attendance records
6. **Days Absent** - Absent days
7. **Half Days** - Partial attendance days
8. **Late Count** - Late arrivals
9. **Overtime Hours** - Total OT hours
10. **Absent Deduction** - Salary deduction for absences
11. **Late Deduction** - Deduction for late arrivals
12. **OT Payment** - Overtime compensation

**Use Case:**
- Verify payroll calculations against attendance
- Attendance audits
- Deduction justifications
- Overtime payment verification

---

### Sheet 5: Bank Transfer
**Purpose:** Ready-to-use bank transfer list for payment processing

**Columns:**
1. **S/No**
2. **Full Name**
3. **Employee ID**
4. **Department**
5. **Bank Code** - e.g., CBE, Dashen, Awash
6. **Account Number** - Employee's bank account
7. **Branch** - Bank branch name
8. **Net Pay (ETB)** - Amount to transfer
9. **Month** - Payroll month

**Use Case:**
- **Upload to banking portal** for bulk salary transfers
- Bank reconciliation
- Payment verification
- Audit trail

**Format:** Ready for Ethiopian banking systems

---

### Sheet 6: Tax & Pension
**Purpose:** Tax and pension contribution breakdown

**Columns:**
1. **S/No**
2. **Employee ID**
3. **Full Name**
4. **Taxable Income** - Income subject to tax
5. **Income Tax** - Tax amount
6. **Tax Rate (%)** - Effective tax rate
7. **Pension Employee (7%)** - Employee contribution
8. **Pension Employer (11%)** - Employer contribution
9. **Total Pension** - Combined pension

**Use Case:**
- **Tax authority reporting** (Ethiopian Revenue & Customs Authority)
- **Pension fund reporting** (Private Organizations Employees Pension Scheme)
- Compliance audits
- Employee pension queries

---

## 🚀 How to Export

### Step 1: Navigate to Payroll
1. Login as **Admin** or **HR Manager**
2. Go to **Admin Portal → HR → Payroll**
3. Click on **Payroll Runs**

### Step 2: Select Payroll Run
1. Click on the desired month's payroll run (e.g., "2026-07")
2. View the payroll detail page

### Step 3: Export Excel
**For Approved Payroll:**
- Click the green **"Excel Report"** button
- File downloads automatically as `payroll_detailed_2026-07.xlsx`

**For Paid Payroll:**
- Excel Report button is available with a border style
- Same comprehensive report

---

## 📋 Export Requirements

### Prerequisites
- ✅ Backend server running (`python manage.py runserver`)
- ✅ Logged in as Admin/HR Manager/HR Officer
- ✅ Payroll run must be **Processed** (have payslips)
- ✅ Authentication token must be valid

### Technical Requirements
- **Backend:** Python 3.x + Django + openpyxl library
- **Frontend:** React + TypeScript
- **Browser:** Modern browser with download support

---

## 🎨 Excel Formatting Features

### Professional Styling
- **Header rows:** Blue background (#366092), white bold text
- **Title cells:** Large blue text for sheet titles
- **Currency columns:** Ethiopian Birr format with thousand separators
- **Borders:** All data cells have borders
- **Alignment:** Numbers right-aligned, text left-aligned, IDs centered
- **Column widths:** Auto-sized for content

### Color Coding
- 🔵 Blue headers for all sheets
- 💚 Currency values in standard format
- ⚪ Clean white data cells with borders

---

## 💡 Use Cases by Role

### For HR Manager
- **Monthly payroll approval**
- Employee salary reviews
- Allowance verification
- Attendance vs pay reconciliation

### For Finance Team
- **Bank transfer processing**
- Financial reporting
- Budget vs actual analysis
- Cost center allocation

### For Compliance Officer
- **Tax authority submissions**
- **Pension fund reporting**
- Audit trail maintenance
- Labor law compliance

### For General Manager
- **Monthly payroll summary**
- Departmental cost analysis
- Headcount and payroll trends
- Board reporting

---

## 🔍 Data Accuracy

### Attendance Integration
The Excel export **fetches live attendance data** from the database for each employee:
- ✅ Present days counted from `status='present'`
- ✅ Absent days from `status='absent'`
- ✅ Late arrivals from `status='late'`
- ✅ Overtime hours summed from all records

### Allowances
- ✅ Fetched from `EmployeeAllowance` records
- ✅ Linked to `Allowance` types (Housing, Transport, Meals)
- ✅ Shows taxable status for tax reporting

### Calculations
All financial calculations follow **Ethiopian labor law**:
- 📌 26 working days per month (configurable)
- 📌 7% employee pension contribution
- 📌 11% employer pension contribution
- 📌 Progressive income tax brackets (2025 rates)
- 📌 Overtime rates: 1.5x (standard), 1.75x (night), 2.0x (weekend), 2.5x (holiday)

---

## 🛠️ Troubleshooting

### Error: "Excel download failed (HTTP 500)"
**Cause:** Backend processing error

**Solutions:**
1. Check backend console for detailed error
2. Verify `openpyxl` is installed: `pip install openpyxl`
3. Ensure payroll run has processed payslips
4. Check employee data is complete (bank details, etc.)

### Error: "Excel download failed (HTTP 401)"
**Cause:** Authentication failure

**Solutions:**
1. Log out and log back in
2. Check `localStorage` for `abh_access_token`
3. Verify your role has HR permissions

### Error: "File downloads but won't open"
**Cause:** Corrupt file or Excel version mismatch

**Solutions:**
1. Try opening with different Excel version
2. Check file size > 0 bytes
3. Re-download the file
4. Try opening with LibreOffice/Google Sheets

### No Data in Sheets
**Cause:** No payslips or incomplete processing

**Solutions:**
1. Ensure you clicked "Process Payroll" button
2. Verify employees have attendance records
3. Check for processing errors in the UI
4. Run `python manage.py seed_payroll_demo` for test data

---

## 📁 File Naming Convention

```
payroll_detailed_YYYY-MM.xlsx
```

**Examples:**
- `payroll_detailed_2026-07.xlsx` - July 2026
- `payroll_detailed_2026-08.xlsx` - August 2026

**Storage Recommendation:**
```
/Payroll/
  /2026/
    /07-July/
      payroll_detailed_2026-07.xlsx
      bank_transfer_2026-07.csv
    /08-August/
      payroll_detailed_2026-08.xlsx
      bank_transfer_2026-08.csv
```

---

## 🔐 Security & Compliance

### Data Protection
- ✅ Requires HR role authentication
- ✅ Download happens client-side (no server storage)
- ✅ HTTPS recommended for production
- ✅ No employee data logged

### Audit Trail
- ✅ Includes processing timestamp
- ✅ Shows processed_by user (future feature)
- ✅ Immutable after finalization
- ✅ Retention recommended: 7 years (Ethiopian law)

### Privacy
- ⚠️ Contains sensitive employee data
- ⚠️ Password protect files when sharing
- ⚠️ Limit access to authorized personnel only
- ⚠️ Follow GDPR/data protection guidelines

---

## 🆚 Excel vs CSV Exports

| Feature | Excel Report | Bank CSV |
|---------|-------------|----------|
| **Sheets** | 6 comprehensive sheets | Single file |
| **Formatting** | Professional styling | Plain text |
| **Data** | Complete payroll details | Bank transfer only |
| **Use Case** | Reporting & audits | Bank upload |
| **File Size** | Larger (~50-200KB) | Smaller (~5-10KB) |
| **Opens In** | Excel, LibreOffice | Any text editor |

**Recommendation:** 
- Use **Excel** for internal reporting, audits, and analysis
- Use **CSV** for bank transfer uploads only

---

## 📞 Support

**If you encounter issues:**

1. **Check the browser console** (F12 → Console tab)
2. **Check backend logs** (terminal running `python manage.py runserver`)
3. **Verify data:**
   ```bash
   python manage.py shell
   >>> from hr.models import PayrollRun, Payslip
   >>> run = PayrollRun.objects.get(month='2026-07')
   >>> run.payslips.count()  # Should show 5+
   ```

4. **Test with demo data:**
   ```bash
   python manage.py seed_hr_demo
   python manage.py seed_payroll_demo
   ```

---

## 📚 Related Documentation

- [PAYROLL_FIXES_SUMMARY.md](./PAYROLL_FIXES_SUMMARY.md) - Payroll system overview
- [ADMIN_FEATURES_V3.md](./ADMIN_FEATURES_V3.md) - Admin system features
- [HR Configuration Guide](./ADMIN_HR_CONFIGURATION.md) - Payroll settings

---

**Last Updated:** 2026-07-23
**Version:** 1.0
**Module:** HR Payroll Management
