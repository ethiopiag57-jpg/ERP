"""
Management command: setup_default_shifts
========================================
Creates the two hotel default shifts and sets them as the
system-wide default in HRConfiguration:

  1. Standard Work Shift  — Mon–Fri  08:30 → 17:30  (split session, 1h lunch 12:00-13:00)
  2. Saturday Shift        — Sat only  08:30 → 13:00  (no split, 30 min break)

Then optionally back-fills assignments for all active employees
for the next N days (default 90).

Usage:
  python manage.py setup_default_shifts
  python manage.py setup_default_shifts --days 60        # backfill 60 days
  python manage.py setup_default_shifts --no-backfill    # create shifts only, no assignments
"""
from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import date, timedelta


class Command(BaseCommand):
    help = 'Create default hotel shifts and auto-assign to all active employees'

    def add_arguments(self, parser):
        parser.add_argument('--days',        type=int, default=90,
                            help='How many days ahead to create assignments (default 90)')
        parser.add_argument('--no-backfill', action='store_true',
                            help='Only create shifts, do not create assignments')

    def handle(self, *args, **options):
        from hr.models import Shift, ShiftAssignment, Employee, HRConfiguration, Department

        days_ahead   = options['days']
        no_backfill  = options['no_backfill']

        # ── 1. Create / update Standard Weekday Shift (Mon–Fri) ───────────────
        #   days_of_week: 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri  (0=Sun, 6=Sat)
        weekday_shift, created = Shift.objects.update_or_create(
            name='Standard Work Shift',
            defaults=dict(
                shift_type   = 'morning',
                start_time   = '08:30',
                end_time     = '17:30',
                break_minutes= 60,
                split_session= True,
                lunch_start  = '12:00',
                lunch_end    = '13:00',
                color        = 'bg-amber-400',
                description  = 'Default weekday shift — Mon to Fri, 8:30 AM to 5:30 PM with 1h lunch break',
                days_of_week = [1, 2, 3, 4, 5],   # Mon=1 … Fri=5
                is_active    = True,
            ),
        )
        # Attach all departments
        all_depts = list(Department.objects.values_list('id', flat=True))
        weekday_shift.departments.set(all_depts)

        action = 'Created' if created else 'Updated'
        self.stdout.write(self.style.SUCCESS(
            f'{action} weekday shift: {weekday_shift.name} '
            f'({weekday_shift.start_time}–{weekday_shift.end_time}, Mon–Fri)'
        ))

        # ── 2. Create / update Saturday Shift ────────────────────────────────
        #   days_of_week: [6] = Saturday only
        saturday_shift, created = Shift.objects.update_or_create(
            name='Saturday Shift',
            defaults=dict(
                shift_type   = 'morning',
                start_time   = '08:30',
                end_time     = '13:00',
                break_minutes= 30,
                split_session= False,
                lunch_start  = None,
                lunch_end    = None,
                color        = 'bg-blue-500',
                description  = 'Default Saturday shift — 8:30 AM to 1:00 PM',
                days_of_week = [6],               # Sat=6
                is_active    = True,
            ),
        )
        saturday_shift.departments.set(all_depts)

        action = 'Created' if created else 'Updated'
        self.stdout.write(self.style.SUCCESS(
            f'{action} Saturday shift: {saturday_shift.name} '
            f'({saturday_shift.start_time}–{saturday_shift.end_time}, Sat only)'
        ))

        # ── 3. Save as defaults in HRConfiguration ────────────────────────────
        cfg, _ = HRConfiguration.objects.get_or_create(pk=1)
        cfg.default_weekday_shift    = weekday_shift
        cfg.default_saturday_shift   = saturday_shift
        cfg.default_shift_days_ahead = days_ahead
        cfg.save(update_fields=[
            'default_weekday_shift', 'default_saturday_shift',
            'default_shift_days_ahead',
        ])
        self.stdout.write(self.style.SUCCESS(
            f'HRConfiguration updated — default shifts set, {days_ahead} days ahead'
        ))

        if no_backfill:
            self.stdout.write('Skipping backfill (--no-backfill flag set).')
            return

        # ── 4. Back-fill assignments for all active employees ─────────────────
        today      = date.today()
        employees  = Employee.objects.filter(status__in=['active', 'on_leave', 'probation'])
        created_count = 0
        skipped_count = 0

        for emp in employees:
            for delta in range(days_ahead):
                d   = today + timedelta(days=delta)
                dow = d.weekday()   # 0=Mon … 6=Sun (Python)
                # Convert to our format: 0=Sun, 1=Mon … 6=Sat
                our_dow = (dow + 1) % 7

                if our_dow in [1, 2, 3, 4, 5]:    # Mon–Fri
                    target_shift = weekday_shift
                elif our_dow == 6:                  # Saturday
                    target_shift = saturday_shift
                else:
                    continue                        # Sunday → skip

                # Skip if assignment already exists for this employee/date
                if ShiftAssignment.objects.filter(employee=emp, date=d).exists():
                    skipped_count += 1
                    continue

                ShiftAssignment.objects.create(
                    employee = emp,
                    shift    = target_shift,
                    date     = d,
                    status   = 'scheduled',
                    note     = 'Auto-assigned by setup_default_shifts',
                )
                created_count += 1

        self.stdout.write(self.style.SUCCESS(
            f'Back-fill complete: {created_count} assignments created, '
            f'{skipped_count} already existed (skipped).'
        ))
        self.stdout.write(self.style.SUCCESS(
            '\n✅ Default shift setup complete!\n'
            '   Employees will now be auto-assigned these shifts when created.\n'
            '   Run "python manage.py setup_default_shifts" again any time to refresh.'
        ))
