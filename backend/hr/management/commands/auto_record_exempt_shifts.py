"""
Management Command: auto_record_exempt_shifts
=============================================
Automatically records attendance as "present" for every employee
assigned to a shift that has `exempt_from_sign = True` (Boss Shift).

These employees (bosses, managers, executives) do NOT need to physically
sign in or out. Attendance is recorded instantly when they are assigned
to the shift — but this command serves as a daily safety net to catch
any gaps (e.g. assignments added before a date).

Usage:
    python manage.py auto_record_exempt_shifts
    python manage.py auto_record_exempt_shifts --date 2026-07-28
    python manage.py auto_record_exempt_shifts --dry-run

Recommended: run once daily via cron at the start of the work day:
    0 8 * * 1-6 /path/to/venv/bin/python manage.py auto_record_exempt_shifts
"""

import datetime
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from hr.models import ShiftAssignment
from hr.utils import auto_record_exempt_attendance


class Command(BaseCommand):
    help = (
        'Auto-record attendance as "present" for employees assigned to '
        'exempt-from-sign shifts (bosses, managers). No sign-in required.'
    )

    def add_arguments(self, parser):
        parser.add_argument(
            '--date',
            type=str,
            default=None,
            help='Target date YYYY-MM-DD (default: today)',
        )
        parser.add_argument(
            '--dry-run',
            action='store_true',
            default=False,
            help='Show what would be recorded without actually saving.',
        )

    def handle(self, *args, **options):
        raw_date = options.get('date')
        dry_run  = options.get('dry_run', False)

        # ── Resolve target date ──────────────────────────────────────────────
        if raw_date:
            try:
                target_date = datetime.date.fromisoformat(raw_date)
            except ValueError:
                raise CommandError(
                    f'Invalid date format "{raw_date}". Use YYYY-MM-DD.'
                )
        else:
            target_date = datetime.date.today()

        self.stdout.write(
            self.style.HTTP_INFO(
                f'{"[DRY RUN] " if dry_run else ""}'
                f'Auto-recording exempt-shift attendance for {target_date}'
            )
        )

        # ── Get assignments for today that belong to exempt shifts ───────────
        assignments = (
            ShiftAssignment.objects
            .select_related('employee', 'shift')
            .filter(
                date=target_date,
                shift__exempt_from_sign=True,
                shift__is_active=True,
                employee__status='active',
            )
        )

        if not assignments.exists():
            self.stdout.write(
                self.style.WARNING(
                    f'No shift assignments found for exempt shifts on {target_date}. '
                    f'Assign employees to an exempt-from-sign shift first.'
                )
            )
            return

        created_count = 0
        skipped_count = 0

        with transaction.atomic():
            for assignment in assignments:
                employee = assignment.employee
                shift    = assignment.shift

                if dry_run:
                    from hr.models import AttendanceRecord
                    already = AttendanceRecord.objects.filter(
                        employee=employee, date=target_date
                    ).exists()
                    if already:
                        self.stdout.write(
                            f'  ⏭  SKIP  {employee.name} ({employee.employee_id}) '
                            f'— record already exists'
                        )
                        skipped_count += 1
                    else:
                        self.stdout.write(
                            f'  ✅ RECORD {employee.name} ({employee.employee_id}) '
                            f'— shift: {shift.name} '
                            f'[{shift.start_time} → {shift.end_time}]'
                        )
                        created_count += 1
                    continue

                # Real run — use shared utility (idempotent)
                _, was_created = auto_record_exempt_attendance(employee, shift, target_date)
                if was_created:
                    self.stdout.write(
                        f'  ✅ RECORD {employee.name} ({employee.employee_id}) '
                        f'— shift: {shift.name} '
                        f'[{shift.start_time} → {shift.end_time}]'
                    )
                    created_count += 1
                else:
                    self.stdout.write(
                        f'  ⏭  SKIP  {employee.name} ({employee.employee_id}) '
                        f'— record already exists'
                    )
                    skipped_count += 1

        # ── Summary ─────────────────────────────────────────────────────────
        if dry_run:
            self.stdout.write(
                self.style.SUCCESS(
                    f'\n[DRY RUN] Would record {created_count}, '
                    f'skip {skipped_count} (already existed).'
                )
            )
        else:
            self.stdout.write(
                self.style.SUCCESS(
                    f'\n✅ Done: {created_count} record(s) created, '
                    f'{skipped_count} skipped for {target_date}.'
                )
            )
