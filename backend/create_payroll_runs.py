"""
Standalone Django script — run with:
    python create_payroll_runs.py

Deletes any existing payroll runs for 2026-05, 2026-06, 2026-07
and re-creates them from real attendance data already in the database.
"""
import os
import sys
import datetime
from decimal import Decimal

# Bootstrap Django
sys.path.insert(0, os.path.dirname(__file__))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'hotel_backend.settings')

import django
django.setup()

from django.db.models import Sum
from hr.models import (
    Employee, AttendanceRecord, PayrollRun, Payslip,
    PayrollConfig, Allowance, EmployeeAllowance,
)
from hr.views import compute_payslip

MONTHS = ['2026-05', '2026-06', '2026-07']

# ── Active employees ──────────────────────────────────────────────────────────
employees = list(
    Employee.objects.filter(status='active').select_related('department', 'position')
)
print(f'Active employees: {len(employees)}')
if not employees:
    print('No active employees — run seed_hr_demo first.')
    sys.exit(1)

# ── PayrollConfig ─────────────────────────────────────────────────────────────
pc, _ = PayrollConfig.objects.get_or_create(pk=1)
pc.standard_working_days  = 26
pc.daily_rate_basis       = 'basic'
pc.absent_deduction_mode  = 'full_day'
pc.late_deduction_enabled = True
pc.late_minutes_threshold = 15
pc.late_deduction_percent = Decimal('0.5')
pc.overtime_rate_standard = Decimal('1.5')
pc.overtime_rate_night    = Decimal('1.75')
pc.overtime_rate_weekend  = Decimal('2.0')
pc.overtime_rate_holiday  = Decimal('2.5')
pc.save()
print('PayrollConfig ready.')

# ── Allowance types ───────────────────────────────────────────────────────────
al_h, _ = Allowance.objects.get_or_create(
    name='Housing Allowance',
    defaults={'type': 'housing', 'is_taxable': False},
)
al_t, _ = Allowance.objects.get_or_create(
    name='Transport Allowance',
    defaults={'type': 'transport', 'is_taxable': False},
)
al_m, _ = Allowance.objects.get_or_create(
    name='Meals Allowance',
    defaults={'type': 'meals', 'is_taxable': True},
)

for emp in employees:
    basic = float(emp.basic_salary or 0)
    for al, pct in [(al_h, 0.20), (al_t, 0.10), (al_m, 0.05)]:
        EmployeeAllowance.objects.get_or_create(
            employee=emp,
            allowance=al,
            defaults={
                'amount': Decimal(str(round(basic * pct, 2))),
                'effective_from': datetime.date(2026, 1, 1),
            },
        )
print('Allowances ready.\n')

# ── Delete old runs for these months ─────────────────────────────────────────
old = PayrollRun.objects.filter(month__in=MONTHS)
old_count = old.count()
if old_count:
    Payslip.objects.filter(run__in=old).delete()
    old.delete()
    print(f'Deleted {old_count} old payroll run(s).')

# ── Create fresh runs from real attendance ────────────────────────────────────
for month in MONTHS:
    att_total = AttendanceRecord.objects.filter(date__startswith=month).count()
    present   = AttendanceRecord.objects.filter(
        date__startswith=month, status__in=['present', 'late']
    ).count()
    absent    = AttendanceRecord.objects.filter(
        date__startswith=month, status='absent'
    ).count()
    att_pct   = round(present / max(att_total, 1) * 100, 1)

    print(f'── {month}  [{att_total} att records | {present} present | {absent} absent | {att_pct}% rate]')

    run = PayrollRun.objects.create(
        month=month,
        status='draft',
        notes=f'Created from real attendance — {month}',
    )

    payslips_to_create = []
    for emp in employees:
        override = {'basic_salary': float(emp.basic_salary or 0)}
        data = compute_payslip(emp, month, override)
        data.pop('_attendance', None)

        gross  = float(data.get('gross_income', 0))
        net    = float(data.get('net_pay', 0))
        a_days = int(data.get('absent_days', 0))
        l_min  = int(data.get('total_late_minutes', 0) or 0)
        ot_pay = float(data.get('overtime_pay', 0))

        print(
            f'  {emp.name:<22} '
            f'gross={gross:>10,.2f}  '
            f'net={net:>10,.2f}  '
            f'absent={a_days}d  '
            f'late={l_min}m  '
            f'OT=ETB {ot_pay:,.2f}'
        )
        payslips_to_create.append(Payslip(run=run, employee=emp, **data))

    Payslip.objects.bulk_create(payslips_to_create)

    agg = run.payslips.aggregate(
        tg=Sum('gross_income'),
        tn=Sum('net_pay'),
        tt=Sum('income_tax'),
        tpe=Sum('pension_employee'),
        tper=Sum('pension_employer'),
    )
    run.total_gross            = agg['tg'] or 0
    run.total_net              = agg['tn'] or 0
    run.total_tax              = agg['tt'] or 0
    run.total_pension_employee = agg['tpe'] or 0
    run.total_pension_employer = agg['tper'] or 0
    run.save()

    print(
        f'  → TOTAL  gross=ETB {float(run.total_gross):>12,.2f}  '
        f'net=ETB {float(run.total_net):>12,.2f}  '
        f'tax=ETB {float(run.total_tax):>10,.2f}\n'
    )

# ── Summary ───────────────────────────────────────────────────────────────────
print('═' * 60)
print('✅  All 3 payroll runs created from real attendance data.')
print('═' * 60)
print()
print('Next steps:')
print('  1. HR → Payroll → Payroll Runs → open any month')
print('  2. Review payslips (absent/late deductions applied)')
print('  3. Approve → Bank CSV → Finalize (Endo Mon)')
