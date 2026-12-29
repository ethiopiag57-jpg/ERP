"""
Management command: seed_payroll_demo
Usage:
    python manage.py seed_payroll_demo                    # seeds June + July 2026 (default)
    python manage.py seed_payroll_demo --month 2026-07    # single month
    python manage.py seed_payroll_demo --reset             # clears all payroll/attendance first

Seeds:
  - PayrollConfig (standard 26-day month, all OT rates)
  - June 2026  → realistic attendance (present / late / absent / OT mix)
  - July 2026  → perfect attendance (everyone present every working day + some OT)
  - A complete PayrollRun (status: draft) with payslips for each month
  - Employee allowances (housing, transport, meals) for all active employees
"""
import datetime
import random
import calendar
from decimal import Decimal
from django.core.management.base import BaseCommand
from django.utils import timezone


class Command(BaseCommand):
    help = 'Seed payroll demo data: June 2026 (realistic) + July 2026 (perfect attendance)'

    def add_arguments(self, parser):
        parser.add_argument(
            '--month', default=None,
            help='Seed a single month in YYYY-MM format. '
                 'If omitted, seeds BOTH 2026-06 (realistic) and 2026-07 (perfect).',
        )
        parser.add_argument(
            '--reset', action='store_true',
            help='Delete all payroll + attendance data before seeding',
        )

    def handle(self, *args, **options):
        from hr.models import (
            Employee, AttendanceRecord, Shift,
            Allowance, EmployeeAllowance, PayrollConfig, HRConfiguration,
            PayrollRun, Payslip,
        )
        from hr.views import compute_payslip

        # ── Decide which months to seed ───────────────────────────────────────
        if options['month']:
            months_to_seed = [(options['month'], 'realistic')]   # always realistic for single-month testing
        else:
            months_to_seed = [
                ('2026-06', 'realistic'),   # June  — varied attendance
                ('2026-07', 'perfect'),     # July  — 100 % present
            ]

        # ── Optional reset ────────────────────────────────────────────────────
        if options['reset']:
            self.stdout.write(self.style.WARNING('  Clearing ALL payroll + attendance data…'))
            Payslip.objects.all().delete()
            PayrollRun.objects.all().delete()
            AttendanceRecord.objects.all().delete()
            EmployeeAllowance.objects.all().delete()
            self.stdout.write(self.style.SUCCESS('  Cleared.\n'))

        # ── 1. PayrollConfig ──────────────────────────────────────────────────
        self.stdout.write('  [1/4] PayrollConfig…')
        pc, _ = PayrollConfig.objects.get_or_create(pk=1)
        pc.standard_working_days  = 26
        pc.daily_rate_basis       = 'basic'
        pc.absent_deduction_mode  = 'full_day'
        pc.late_deduction_enabled = True
        pc.late_minutes_threshold = 15          # 15-min grace before deduction starts
        pc.late_deduction_percent = Decimal('0.5')
        pc.overtime_rate_standard = Decimal('1.5')
        pc.overtime_rate_night    = Decimal('1.75')
        pc.overtime_rate_weekend  = Decimal('2.0')
        pc.overtime_rate_holiday  = Decimal('2.5')
        pc.save()
        self.stdout.write(self.style.SUCCESS('    ✓ PayrollConfig saved'))

        # ── 2. Allowance types ────────────────────────────────────────────────
        self.stdout.write('  [2/4] Allowance types…')
        al_housing,   _ = Allowance.objects.get_or_create(
            name='Housing Allowance',
            defaults={'type': 'housing', 'is_taxable': False},
        )
        al_transport, _ = Allowance.objects.get_or_create(
            name='Transport Allowance',
            defaults={'type': 'transport', 'is_taxable': False},
        )
        al_meals, _     = Allowance.objects.get_or_create(
            name='Meals Allowance',
            defaults={'type': 'meals', 'is_taxable': True},
        )
        self.stdout.write(self.style.SUCCESS('    ✓ Allowance types ready'))

        # ── 3. Employee allowances ────────────────────────────────────────────
        self.stdout.write('  [3/4] Employee allowances…')
        employees = list(
            Employee.objects.filter(status='active')
                            .select_related('department', 'position')
        )
        if not employees:
            self.stdout.write(self.style.ERROR(
                '    ✗ No active employees found. Run seed_hr_demo first.'
            ))
            return

        for emp in employees:
            basic = float(emp.basic_salary or 0)
            for al, pct in [(al_housing, 0.20), (al_transport, 0.10), (al_meals, 0.05)]:
                EmployeeAllowance.objects.get_or_create(
                    employee=emp, allowance=al,
                    defaults={
                        'amount':         Decimal(str(round(basic * pct, 2))),
                        'effective_from': datetime.date(2026, 1, 1),
                    },
                )
        self.stdout.write(self.style.SUCCESS(
            f'    ✓ Allowances assigned to {len(employees)} employees'
        ))

        # ── 4. Seed attendance + payroll runs per month ───────────────────────
        # Build a map: employee → set of weekday numbers (ISO: Mon=1, Sun=7)
        # that are working days according to their shift / department shift
        def get_working_weekdays(emp):
            """Return a set of ISO weekday numbers (1=Mon … 7=Sun) the employee works."""
            from hr.models import ShiftAssignment
            # Try a department shift first
            dept_shift = None
            if emp.department_id:
                dept_shift = Shift.objects.filter(
                    departments=emp.department, is_active=True
                ).first()
            if dept_shift and dept_shift.days_of_week:
                return set(dept_shift.days_of_week)
            # Fallback: Mon–Sat (6-day week, common in Ethiopia)
            return set(range(1, 7))  # 1=Mon … 6=Sat
        shifts = list(Shift.objects.filter(is_active=True))
        default_shift = shifts[0] if shifts else None

        # Shift timing reference
        if default_shift:
            sh = default_shift.start_time.hour
            sm = default_shift.start_time.minute
            eh = default_shift.end_time.hour
            em = default_shift.end_time.minute
            break_mins = default_shift.break_minutes or 30
        else:
            sh, sm, eh, em, break_mins = 8, 0, 17, 0, 30

        shift_start = f'{sh:02d}:{sm:02d}'
        shift_end   = f'{eh:02d}:{em:02d}'
        shift_mins  = (eh * 60 + em) - (sh * 60 + sm)
        if shift_mins < 0:
            shift_mins += 1440  # overnight
        full_work_hrs = Decimal(str(round((shift_mins - break_mins) / 60, 2)))

        today = datetime.date.today()

        for month, att_mode in months_to_seed:
            year_i, mon_i   = map(int, month.split('-'))
            days_in_month   = calendar.monthrange(year_i, mon_i)[1]

            self.stdout.write(f'\n  ── Month: {month}  mode={att_mode} ──────────────────────────')

            # ── Attendance records ────────────────────────────────────────────
            self.stdout.write(f'  [4a] Attendance records for {month}…')
            random.seed(99)   # fixed seed for reproducibility
            att_count = 0

            for emp in employees:
                # Assign a reliability profile per employee for realistic months
                if att_mode == 'perfect':
                    profile = 'perfect'
                elif att_mode == 'realistic':
                    # Weighted realistic profiles
                    profile = random.choices(
                        ['reliable', 'sometimes_late', 'has_absences'],
                        weights=[50, 30, 20],
                    )[0]
                else:
                    # 'auto' = realistic for past months, perfect for future
                    profile = 'perfect' if datetime.date(year_i, mon_i, 1) > today else 'reliable'

                # Get this employee's working weekdays (ISO: Mon=1 … Sun=7)
                emp_working_weekdays = get_working_weekdays(emp)

                for day in range(1, days_in_month + 1):
                    date = datetime.date(year_i, mon_i, day)

                    # Skip future dates only in 'auto' mode
                    if date > today and att_mode == 'auto':
                        continue

                    # Use ISO weekday (Mon=1 … Sun=7) — skip non-working days per shift
                    iso_dow = date.isoweekday()   # Mon=1 … Sun=7
                    if iso_dow not in emp_working_weekdays:
                        continue

                    dow = date.weekday()   # 0=Mon … 6=Sun (used for OT classification below)

                    # ── Determine status ──────────────────────────────────────
                    if profile == 'perfect':
                        status = 'present'
                        late_min = 0
                    elif profile == 'reliable':
                        status = random.choices(
                            ['present', 'late', 'on_leave', 'half_day'],
                            weights=[80, 10, 7, 3],
                        )[0]
                        late_min = random.randint(5, 30) if status == 'late' else 0
                    elif profile == 'sometimes_late':
                        status = random.choices(
                            ['present', 'late', 'absent', 'half_day'],
                            weights=[60, 25, 10, 5],
                        )[0]
                        late_min = random.randint(10, 60) if status == 'late' else 0
                    else:  # has_absences
                        status = random.choices(
                            ['present', 'late', 'absent', 'on_leave'],
                            weights=[55, 15, 20, 10],
                        )[0]
                        late_min = random.randint(5, 45) if status == 'late' else 0

                    # ── Compute check-in / check-out / OT ────────────────────
                    check_in = check_out = None
                    overtime = Decimal('0')
                    working_hours = Decimal('0')

                    if status in ('present', 'late'):
                        # Check-in = shift start + late minutes
                        ci_total = sh * 60 + sm + late_min
                        ci_h, ci_m = divmod(ci_total, 60)
                        check_in = f'{ci_h % 24:02d}:{ci_m:02d}'

                        # OT: perfect profile → 40 % chance of OT; others 20 %
                        ot_chance = 0.40 if profile == 'perfect' else 0.20
                        ot_min = 0
                        if dow < 5 and random.random() < ot_chance:
                            ot_min = random.choice([30, 45, 60, 90, 120])

                        co_total = eh * 60 + em + ot_min
                        co_h, co_m = divmod(co_total, 60)
                        check_out = f'{co_h % 24:02d}:{co_m:02d}'
                        overtime  = Decimal(str(round(ot_min / 60, 2)))
                        working_hours = full_work_hrs

                    elif status == 'half_day':
                        check_in  = shift_start
                        half_mins = shift_mins // 2
                        hco_total = sh * 60 + sm + half_mins
                        hco_h, hco_m = divmod(hco_total, 60)
                        check_out     = f'{hco_h % 24:02d}:{hco_m:02d}'
                        working_hours = Decimal(str(round(half_mins / 60, 2)))

                    # absent / on_leave → no times, no hours

                    AttendanceRecord.objects.update_or_create(
                        employee=emp,
                        date=date,
                        defaults=dict(
                            check_in=check_in,
                            check_out=check_out,
                            lunch_out=None,
                            lunch_in=None,
                            working_hours=working_hours,
                            late_minutes=late_min,
                            early_departure_minutes=0,
                            overtime=overtime,
                            status=status,
                            source='fingerprint',
                            note='Seeded demo' if profile != 'perfect'
                                 else 'Perfect attendance — seeded',
                        ),
                    )
                    att_count += 1

            self.stdout.write(self.style.SUCCESS(
                f'    ✓ {att_count} attendance records created for {month} ({att_mode})'
            ))

            # ── Payroll run + payslips ────────────────────────────────────────
            self.stdout.write(f'  [4b] Payroll run for {month}…')
            run, created = PayrollRun.objects.get_or_create(
                month=month,
                defaults={
                    'status': 'draft',
                    'notes':  f'Demo run — {att_mode} attendance — seeded by seed_payroll_demo',
                },
            )
            if not created:
                run.payslips.all().delete()
                self.stdout.write(self.style.WARNING(
                    f'    Existing run for {month} found — regenerating payslips'
                ))

            payslips_to_create = []
            for emp in employees:
                override = {'basic_salary': float(emp.basic_salary or 0)}
                data = compute_payslip(emp, month, override)
                data.pop('_attendance', None)   # remove internal key
                payslips_to_create.append(Payslip(run=run, employee=emp, **data))

            Payslip.objects.bulk_create(payslips_to_create)

            # Update run totals
            from django.db.models import Sum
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
            run.status = 'draft'
            run.save()

            att_label = {
                'perfect':   '✅ Perfect attendance',
                'realistic': '📊 Realistic (present/late/absent/OT mix)',
                'auto':      '🔄 Auto',
            }.get(att_mode, att_mode)

            self.stdout.write(self.style.SUCCESS(
                f'    ✓ Run {month} [{att_label}]: '
                f'{len(payslips_to_create)} payslips | '
                f'Gross: ETB {float(run.total_gross):,.2f} | '
                f'Net: ETB {float(run.total_net):,.2f}'
            ))

        # ── Summary ───────────────────────────────────────────────────────────
        self.stdout.write(self.style.SUCCESS('\n  ═══════════════════════════════════════'))
        self.stdout.write(self.style.SUCCESS('  ✅  seed_payroll_demo complete!'))
        self.stdout.write(self.style.SUCCESS('  ═══════════════════════════════════════'))
        self.stdout.write('')
        self.stdout.write('  What was seeded:')
        for month, att_mode in months_to_seed:
            label = {
                'perfect':   'July 2026  — PERFECT attendance (100% present)',
                'realistic': 'June 2026  — REALISTIC attendance (present/late/absent/OT)',
            }.get(att_mode, f'{month} — {att_mode}')
            self.stdout.write(f'    • {label}')
        self.stdout.write('')
        self.stdout.write('  Next steps:')
        self.stdout.write('    1.  HR → Attendance → "This Month" → check June/July records')
        self.stdout.write('    2.  HR → Payroll → Calculator → select an employee → Sync')
        self.stdout.write('         June: you will see absent/late deductions in Attendance Impact panel')
        self.stdout.write('         July: you will see Perfect Attendance — no deductions')
        self.stdout.write('    3.  HR → Payroll → Payroll Runs → select a run → Process')
        self.stdout.write('    4.  Approve → Bank CSV → Finalize (Endo Mon)')
        self.stdout.write('')
