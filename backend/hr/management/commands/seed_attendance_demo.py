"""
Management command: seed_attendance_demo
Seeds 3 full months of realistic attendance records for payroll testing.

Rules:
  - Uses each employee's REAL assigned shift (start/end time, break, dept)
  - Falls back to department's default shift, then system default shift
  - Sunday is always off (day off — no record)
  - Saturday follows shift's days_of_week; if not included → day off
  - Each employee gets one fixed reliability profile for the whole period:
      'reliable'       → mostly present, occasional late/leave
      'sometimes_late' → frequent late arrivals, some absent
      'has_absences'   → higher absenteeism, late arrivals, on leave
  - OT: realistic — 20–40% of present/late days
  - Late minutes pulled from real shift start (not hardcoded 08:00)
  - Check-out derived from shift end + optional OT

Usage:
    python manage.py seed_attendance_demo
        → seeds 2026-05, 2026-06, 2026-07

    python manage.py seed_attendance_demo --months 2026-07
        → single month

    python manage.py seed_attendance_demo --reset
        → clears ALL attendance first, then re-seeds
"""
import datetime
import random
import calendar
from decimal import Decimal
from django.core.management.base import BaseCommand


# ── Profile definitions ───────────────────────────────────────────────────────
PROFILES = {
    'reliable': {
        'weights':  [76, 12, 5, 4, 3],   # present/late/absent/half_day/on_leave
        'late_min': (5, 30),
        'ot_chance': 0.35,
        'ot_choices': [30, 45, 60, 90, 120],
    },
    'sometimes_late': {
        'weights':  [55, 28, 8, 5, 4],
        'late_min': (15, 65),
        'ot_chance': 0.20,
        'ot_choices': [30, 45, 60],
    },
    'has_absences': {
        'weights':  [50, 14, 22, 4, 10],
        'late_min': (5, 45),
        'ot_chance': 0.10,
        'ot_choices': [30, 60],
    },
}
STATUS_CHOICES = ['present', 'late', 'absent', 'half_day', 'on_leave']


class Command(BaseCommand):
    help = 'Seed realistic attendance demo data for May, June, July 2026'

    def add_arguments(self, parser):
        parser.add_argument(
            '--months', nargs='+', default=None,
            help='Months to seed in YYYY-MM format. Default: 2026-05 2026-06 2026-07',
        )
        parser.add_argument(
            '--reset', action='store_true',
            help='Delete ALL existing attendance records before seeding',
        )

    def handle(self, *args, **options):
        from hr.models import (
            Employee, AttendanceRecord, Shift, ShiftAssignment,
        )

        months = options['months'] or ['2026-05', '2026-06', '2026-07']

        if options['reset']:
            self.stdout.write(self.style.WARNING('  Clearing ALL attendance records…'))
            deleted, _ = AttendanceRecord.objects.all().delete()
            self.stdout.write(self.style.SUCCESS(f'  Cleared {deleted} records.\n'))

        # ── Active employees ──────────────────────────────────────────────────
        employees = list(
            Employee.objects.filter(status='active')
                            .select_related('department', 'position')
                            .order_by('id')
        )
        if not employees:
            self.stdout.write(self.style.ERROR(
                '  ✗ No active employees. Run: python manage.py seed_hr_demo'
            ))
            return

        self.stdout.write(self.style.HTTP_INFO(
            f'\n  Seeding attendance — {len(employees)} employees × '
            f'{len(months)} months\n'
        ))

        # ── All active shifts ─────────────────────────────────────────────────
        shifts_qs   = list(Shift.objects.filter(is_active=True).prefetch_related('departments'))
        default_shift = (
            next((s for s in shifts_qs if s.is_default), None)
            or next((s for s in shifts_qs if s.shift_type == 'morning'), None)
            or (shifts_qs[0] if shifts_qs else None)
        )

        # ── Pre-load all shift assignments keyed "empId:YYYY-MM-DD" ──────────
        # Load for the full date range to avoid N+1 queries
        first_date = f'{months[0]}-01'
        last_year, last_mon = map(int, months[-1].split('-'))
        last_day   = calendar.monthrange(last_year, last_mon)[1]
        last_date  = f'{months[-1]}-{last_day:02d}'

        assignment_map: dict[str, 'Shift'] = {}
        for a in (
            ShiftAssignment.objects
            .filter(date__gte=first_date, date__lte=last_date)
            .select_related('shift')
        ):
            if a.shift_id:
                assignment_map[f'{a.employee_id}:{a.date}'] = a.shift

        # ── Assign a fixed profile per employee (seed=1 → reproducible) ──────
        rng = random.Random(1)
        emp_profiles: dict[int, str] = {}
        for emp in employees:
            emp_profiles[emp.id] = rng.choices(
                list(PROFILES.keys()),
                weights=[50, 30, 20],
            )[0]

        self.stdout.write('  Employee profiles:')
        for emp in employees:
            p = emp_profiles[emp.id]
            dept_shift = next(
                (s for s in shifts_qs if emp.department_id in [d.id for d in s.departments.all()]),
                default_shift,
            )
            shift_label = dept_shift.name if dept_shift else 'No shift'
            self.stdout.write(
                f'    {emp.name:<22} profile={p:<15} shift={shift_label}'
            )

        # ── Seed month by month ───────────────────────────────────────────────
        grand_created = 0
        grand_updated = 0

        for month in months:
            year_i, mon_i = map(int, month.split('-'))
            days_in_month = calendar.monthrange(year_i, mon_i)[1]

            self.stdout.write(f'\n  ── {month}  ({days_in_month} days) ──────────────────────────')

            # Use a per-month seed so each month has different day-level variation
            # but employee profiles stay consistent
            month_rng = random.Random(year_i * 100 + mon_i)

            month_created = 0
            month_updated = 0

            for emp in employees:
                profile_name = emp_profiles[emp.id]
                profile      = PROFILES[profile_name]

                # Resolve department's default shift for this employee
                dept_shift = next(
                    (s for s in shifts_qs
                     if emp.department_id in [d.id for d in s.departments.all()]
                     and s.is_active),
                    default_shift,
                )

                for day in range(1, days_in_month + 1):
                    date = datetime.date(year_i, mon_i, day)
                    dow  = date.weekday()   # 0=Mon … 6=Sun
                    iso_date = date.isoformat()

                    # ── Resolve the actual shift for this emp+date ────────────
                    eff_shift = (
                        assignment_map.get(f'{emp.id}:{iso_date}')
                        or dept_shift
                        or default_shift
                    )

                    if not eff_shift:
                        # No shift at all — skip (no expected attendance)
                        continue

                    # ── Day-off logic ─────────────────────────────────────────
                    # days_of_week uses ISO: 1=Mon … 7=Sun
                    # Python weekday: 0=Mon … 6=Sun → iso = dow+1
                    iso_dow = dow + 1   # 1=Mon … 7=Sun
                    shift_days = eff_shift.days_of_week or [1, 2, 3, 4, 5, 6]
                    if iso_dow not in shift_days:
                        continue     # day off for this employee's shift

                    # ── Shift timing ──────────────────────────────────────────
                    sh_ = eff_shift.start_time.hour
                    sm_ = eff_shift.start_time.minute
                    eh_ = eff_shift.end_time.hour
                    em_ = eff_shift.end_time.minute
                    brk = eff_shift.break_minutes or 30

                    s_mins = (eh_ * 60 + em_) - (sh_ * 60 + sm_)
                    if s_mins <= 0:
                        s_mins += 1440   # overnight shift
                    full_hrs = Decimal(str(round((s_mins - brk) / 60, 2)))

                    # ── Determine status ──────────────────────────────────────
                    status = month_rng.choices(STATUS_CHOICES, weights=profile['weights'])[0]
                    late_min = 0
                    if status == 'late':
                        lo, hi   = profile['late_min']
                        late_min = month_rng.randint(lo, hi)

                    # ── Compute times ─────────────────────────────────────────
                    check_in  = None
                    check_out = None
                    overtime  = Decimal('0')
                    working_hours = Decimal('0')

                    if status in ('present', 'late'):
                        # Check-in = shift start + late minutes
                        ci_mins = sh_ * 60 + sm_ + late_min
                        ci_h, ci_m = divmod(ci_mins, 60)
                        check_in = f'{ci_h % 24:02d}:{ci_m:02d}'

                        # Overtime — realistic chance on weekdays
                        ot_min = 0
                        if dow < 5 and month_rng.random() < profile['ot_chance']:
                            ot_min = month_rng.choice(profile['ot_choices'])
                        elif dow == 5 and month_rng.random() < profile['ot_chance'] * 0.5:
                            # Saturday OT at half the chance
                            ot_min = month_rng.choice([30, 60])

                        co_mins = eh_ * 60 + em_ + ot_min
                        co_h, co_m = divmod(co_mins, 60)
                        check_out     = f'{co_h % 24:02d}:{co_m:02d}'
                        overtime      = Decimal(str(round(ot_min / 60, 2)))
                        working_hours = full_hrs

                    elif status == 'half_day':
                        check_in = f'{sh_:02d}:{sm_:02d}'
                        half_mins = s_mins // 2
                        hco_total = sh_ * 60 + sm_ + half_mins
                        hco_h, hco_m = divmod(hco_total, 60)
                        check_out     = f'{hco_h % 24:02d}:{hco_m:02d}'
                        working_hours = Decimal(str(round(half_mins / 60, 2)))

                    # absent / on_leave → no times, no hours

                    # ── Upsert record ─────────────────────────────────────────
                    _, created = AttendanceRecord.objects.update_or_create(
                        employee_id=emp.id,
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
                            note=f'Demo · {profile_name} · {eff_shift.name}',
                            edited=False,
                        ),
                    )
                    if created:
                        month_created += 1
                    else:
                        month_updated += 1

            grand_created += month_created
            grand_updated += month_updated

            # ── Month stats ───────────────────────────────────────────────────
            from hr.models import AttendanceRecord as AR
            recs    = AR.objects.filter(date__startswith=month)
            total_m = recs.count()
            n_present = recs.filter(status='present').count()
            n_late    = recs.filter(status='late').count()
            n_absent  = recs.filter(status='absent').count()
            n_half    = recs.filter(status='half_day').count()
            n_leave   = recs.filter(status='on_leave').count()
            n_ot      = recs.filter(overtime__gt=0).count()

            att_pct = round((n_present + n_late) / max(total_m, 1) * 100, 1)

            self.stdout.write(self.style.SUCCESS(
                f'    ✓ {total_m} records | '
                f'Present:{n_present} Late:{n_late} Absent:{n_absent} '
                f'Half:{n_half} Leave:{n_leave} OT:{n_ot} | '
                f'Rate:{att_pct}%'
            ))

        # ── Grand summary ─────────────────────────────────────────────────────
        self.stdout.write(self.style.SUCCESS('\n  ══════════════════════════════════════════════'))
        self.stdout.write(self.style.SUCCESS('  ✅  seed_attendance_demo complete'))
        self.stdout.write(self.style.SUCCESS('  ══════════════════════════════════════════════'))
        self.stdout.write(f'  New records : {grand_created}')
        self.stdout.write(f'  Updated     : {grand_updated}')
        self.stdout.write(f'  Months      : {", ".join(months)}')
        self.stdout.write('')
        self.stdout.write('  Payroll test flow:')
        self.stdout.write('    1. HR → Payroll → Payroll Runs → Create for 2026-05 / 06 / 07')
        self.stdout.write('    2. Process Payroll → absent deductions + OT applied automatically')
        self.stdout.write('    3. HR → Payroll → Calculator → pick employee → Sync → see impact')
        self.stdout.write('    4. HR → Attendance → switch to "This Month" or "Custom" to browse')
        self.stdout.write('')
