"""Quick test: simulate what PayrollRunProcessView does."""
import os
os.environ['DJANGO_SETTINGS_MODULE'] = 'hotel_backend.settings'
import django
django.setup()

from hr.models import PayrollRun, Employee, Payslip
from hr.views import compute_payslip

emp = Employee.objects.filter(status='active').first()
if not emp:
    print('ERROR: No active employees found. Run seed_hr_demo first.')
else:
    print(f'Employee: {emp.name}  basic={emp.basic_salary}')
    try:
        data = compute_payslip(emp, '2026-07', {'basic_salary': float(emp.basic_salary or 0)})
        att = data.pop('_attendance', None)
        print(f'compute_payslip OK  gross={data["gross_income"]}  net={data["net_pay"]}')
        print(f'  attendance context: {att}')

        run = PayrollRun.objects.filter(month='2026-07').first()
        if run:
            slip = Payslip(run=run, employee=emp, **data)
            print('Payslip() constructor: OK')
        else:
            print('No 2026-07 run found — creating temporary one')
            run = PayrollRun(month='2026-07', status='draft')
            slip = Payslip(run=run, employee=emp, **data)
            print('Payslip() constructor: OK')
    except Exception as e:
        import traceback
        print(f'ERROR: {type(e).__name__}: {e}')
        traceback.print_exc()

print('\nTest complete.')
