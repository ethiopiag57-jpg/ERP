"""Quick diagnostic — run with: python manage.py runscript check_payslip (or python check_payslip.py)"""
import os
import sys
import django

sys.path.insert(0, os.path.dirname(__file__))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'hotel_backend.settings')
django.setup()

from hr.models import Employee, AttendanceRecord, Payslip, PayrollRun
from hr.views import compute_payslip

print("=== Attendance records in DB for 2026-06 ===")
total = AttendanceRecord.objects.filter(date__startswith='2026-06').count()
print(f"Total: {total}")

emp = Employee.objects.filter(status='active').first()
att = AttendanceRecord.objects.filter(employee=emp, date__startswith='2026-06')
print(f"\nEmployee: {emp.name}")
print(f"Records: {att.count()}")
print(f"Absent: {att.filter(status='absent').count()}")
print(f"Late:   {att.filter(status='late').count()}")
print(f"Present:{att.filter(status='present').count()}")

print("\n=== compute_payslip result ===")
data = compute_payslip(emp, '2026-06', {'basic_salary': float(emp.basic_salary)})
for k, v in data.items():
    if k != '_attendance':
        print(f"  {k}: {v}")

print("\n=== Saved Payslip from DB ===")
run = PayrollRun.objects.filter(month='2026-06').first()
if run:
    slip = run.payslips.filter(employee=emp).first()
    if slip:
        print(f"  basic_salary:        {slip.basic_salary}")
        print(f"  gross_income:        {slip.gross_income}")
        print(f"  attendance_deduction:{slip.attendance_deduction}")
        print(f"  other_deductions:    {slip.other_deductions}")
        print(f"  days_present:        {slip.days_present}")
        print(f"  days_absent:         {slip.days_absent}")
        print(f"  days_late:           {slip.days_late}")
        print(f"  net_pay:             {slip.net_pay}")
        print(f"  notes:               {slip.notes[:100]}")
    else:
        print("  No payslip found for this employee")
else:
    print("  No payroll run for 2026-06")
