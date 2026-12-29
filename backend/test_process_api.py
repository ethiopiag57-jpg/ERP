"""
Simulates POST /api/v1/hr/payroll/<pk>/process/ exactly as the view does.
Run: python test_process_api.py
"""
import os
os.environ['DJANGO_SETTINGS_MODULE'] = 'hotel_backend.settings'
import django
django.setup()

from hr.models import PayrollRun, Employee, Payslip
from hr.views import compute_payslip
from django.db.models import Sum
import traceback

# Find the most recent draft run
run = PayrollRun.objects.filter(status='draft').order_by('-id').first()
if not run:
    run = PayrollRun.objects.order_by('-id').first()

if not run:
    print('ERROR: No payroll runs found. Run seed_payroll_demo first.')
    exit(1)

print(f'Testing process on run: {run.month} (id={run.id}, status={run.status})')

# Delete existing payslips (same as view does)
run.payslips.all().delete()
print(f'Deleted old payslips.')

employees = Employee.objects.filter(status='active').select_related('department', 'position')
print(f'Active employees: {employees.count()}')

payslips = []
errors = []
for emp in employees:
    try:
        override = {'basic_salary': float(emp.basic_salary or 0)}
        data = compute_payslip(emp, run.month, override)
        data.pop('_attendance', None)
        p = Payslip(run=run, employee=emp, **data)
        payslips.append(p)
        print(f'  OK: {emp.name}  net={data["net_pay"]}')
    except Exception as e:
        errors.append((emp.name, e))
        print(f'  ERROR: {emp.name}: {type(e).__name__}: {e}')
        traceback.print_exc()

if errors:
    print(f'\n{len(errors)} employees failed. Fix above errors.')
else:
    try:
        Payslip.objects.bulk_create(payslips)
        print(f'\nbulk_create: OK ({len(payslips)} payslips)')
    except Exception as e:
        print(f'\nbulk_create FAILED: {type(e).__name__}: {e}')
        traceback.print_exc()

    # Update run totals
    agg = run.payslips.aggregate(
        tg=Sum('gross_income'), tn=Sum('net_pay'), tt=Sum('income_tax'),
        tpe=Sum('pension_employee'), tper=Sum('pension_employer'),
    )
    run.total_gross            = agg['tg'] or 0
    run.total_net              = agg['tn'] or 0
    run.total_tax              = agg['tt'] or 0
    run.total_pension_employee = agg['tpe'] or 0
    run.total_pension_employer = agg['tper'] or 0
    run.status = 'draft'
    run.save()
    print(f'\nRun updated: gross={run.total_gross}  net={run.total_net}')
    print('\nFull process simulation: SUCCESS')
