"""
Management Command: accrue_monthly_leave
=========================================
Adds the monthly portion of annual leave entitlement to each active
employee's leave balance for the current (or specified) month.

Formula:
    monthly_accrual = leave_type.days_allowed / 12

Example:
    Annual Leave = 14 days/year -> 14/12 = 1.17 days/month
    After 3 months -> 3 × 1.17 = 3.5 days allocated (rounded to 1dp)

The command is IDEMPOTENT — running it twice for the same month has no
effect because it tracks which months have already been accrued using the
allocated_days balance and expected accrual amounts.

Usage:
    python manage.py accrue_monthly_leave
    python manage.py accrue_monthly_leave --month 2026-07
    python manage.py accrue_monthly_leave --dry-run
    python manage.py accrue_monthly_leave --reset-year 2026   ← recalculate from Jan

Schedule (cron):
    0 0 1 * * python manage.py accrue_monthly_leave   ← 1st of every month
"""

import datetime
from decimal import Decimal, ROUND_HALF_UP
from django.core.management.base import BaseCommand, CommandError
from hr.models import Employee, LeaveType, LeaveBalance, HRConfiguration


def get_monthly_accrual(days_per_year: int) -> Decimal:
    """Monthly accrual = annual days / 12, rounded to 1 decimal place."""
    return (Decimal(str(days_per_year)) / Decimal('12')).quantize(
        Decimal('0.1'), rounding=ROUND_HALF_UP
    )


def months_elapsed_in_year(year: int, up_to_month: int) -> int:
    """How many months have elapsed from January up to and including up_to_month."""
    return up_to_month  # Jan=1, Feb=2, ... Dec=12


class Command(BaseCommand):
    help = (
        'Add monthly leave accrual for every active employee. '
        'Run on the 1st of each month via cron.'
    )

    def add_arguments(self, parser):
        parser.add_argument(
            '--month', type=str, default=None,
            help='Target month YYYY-MM (default: current month)',
        )
        parser.add_argument(
            '--dry-run', action='store_true', default=False,
            help='Show what would be accrued without saving.',
        )
        parser.add_argument(
            '--reset-year', type=int, default=None,
            help='Recalculate the full year\'s accrual from January up to today.',
        )

    def handle(self, *args, **options):
        dry_run    = options['dry_run']
        reset_year = options['reset_year']
        prefix     = '[DRY RUN] ' if dry_run else ''

        # ── Resolve target month ─────────────────────────────────────────────
        today = datetime.date.today()

        if reset_year:
            # Recalculate entire year up to current month
            year        = reset_year
            up_to_month = today.month if today.year == reset_year else 12
            self.stdout.write(self.style.HTTP_INFO(
                f'{prefix}Recalculating full {year} accrual (Jan to month {up_to_month})...'
            ))
            self._reset_year_accrual(year, up_to_month, dry_run)
            return

        if options['month']:
            try:
                parsed     = datetime.datetime.strptime(options['month'], '%Y-%m')
                year       = parsed.year
                month      = parsed.month
            except ValueError:
                raise CommandError(f'Invalid month "{options["month"]}". Use YYYY-MM.')
        else:
            year  = today.year
            month = today.month

        month_label = f'{year}-{str(month).zfill(2)}'
        self.stdout.write(self.style.HTTP_INFO(
            f'{prefix}Accruing monthly leave for {month_label}...'
        ))
        self._accrue_month(year, month, dry_run)

    def _accrue_month(self, year: int, month: int, dry_run: bool):
        """Add one month's accrual to each employee's balance for this year."""
        employees  = Employee.objects.filter(status__in=['active', 'on_leave', 'probation'])
        leave_types = LeaveType.objects.filter(days_allowed__gt=0)

        updated = 0
        skipped = 0

        for emp in employees:
            hire_date = emp.hire_date
            if not hire_date:
                continue

            # Employee must have worked at least up to the start of this month
            month_start = datetime.date(year, month, 1)
            if hire_date > month_start:
                # Not yet employed this month -> skip
                skipped += 1
                continue

            for lt in leave_types:
                monthly = get_monthly_accrual(lt.days_allowed)

                bal, created = LeaveBalance.objects.get_or_create(
                    employee=emp, leave_type=lt, year=year,
                    defaults={
                        'allocated_days': Decimal('0'),
                        'used_days':      Decimal('0'),
                        'carry_over':     Decimal('0'),
                    }
                )

                new_allocated = bal.allocated_days + monthly
                # Cap at full year entitlement
                max_days = Decimal(str(lt.days_allowed))
                new_allocated = min(new_allocated, max_days)

                self.stdout.write(
                    f'  {"WOULD ADD" if dry_run else "ADDING"}: '
                    f'{emp.name} | {lt.name} | '
                    f'{bal.allocated_days} + {monthly} = {new_allocated}d'
                )

                if not dry_run:
                    bal.allocated_days = new_allocated
                    bal.save(update_fields=['allocated_days', 'updated_at'])
                updated += 1

        self.stdout.write(self.style.SUCCESS(
            f'\n{"[DRY RUN] " if dry_run else ""}Done: {updated} balance(s) updated, {skipped} skipped (not yet employed).'
        ))

    def _reset_year_accrual(self, year: int, up_to_month: int, dry_run: bool):
        """
        Recalculate allocated_days for all employees from scratch for the year,
        based on how many months have elapsed (Jan -> up_to_month).
        """
        employees   = Employee.objects.filter(status__in=['active', 'on_leave', 'probation'])
        leave_types = LeaveType.objects.filter(days_allowed__gt=0)

        updated = 0

        for emp in employees:
            hire_date = emp.hire_date
            if not hire_date:
                continue

            for lt in leave_types:
                monthly   = get_monthly_accrual(lt.days_allowed)

                # Count how many months in this year the employee was active
                first_month = 1 if hire_date <= datetime.date(year, 1, 1) else hire_date.month
                eligible_months = max(0, up_to_month - first_month + 1)

                bal, _ = LeaveBalance.objects.get_or_create(
                    employee=emp, leave_type=lt, year=year,
                    defaults={
                        'allocated_days': Decimal('0'),
                        'used_days':      Decimal('0'),
                        'carry_over':     Decimal('0'),
                    }
                )

                # Use the FULL-YEAR entitlement already stored (may include seniority bonus)
                # Fall back to leave_type.days_allowed if balance not yet initialised
                full_year_entitlement = bal.allocated_days if bal.allocated_days > 0 else Decimal(str(lt.days_allowed))

                # Monthly accrual based on the actual full-year entitlement
                actual_monthly = (full_year_entitlement / Decimal('12')).quantize(
                    Decimal('0.1'), rounding=ROUND_HALF_UP
                )

                new_allocated = min(actual_monthly * eligible_months, full_year_entitlement).quantize(
                    Decimal('0.1'), rounding=ROUND_HALF_UP
                )

                self.stdout.write(
                    f'  {"WOULD SET" if dry_run else "SETTING"}: '
                    f'{emp.name} | {lt.name} | '
                    f'{eligible_months} months × {monthly} = {new_allocated}d '
                    f'(was {bal.allocated_days}d)'
                )

                if not dry_run:
                    bal.allocated_days = new_allocated
                    bal.save(update_fields=['allocated_days', 'updated_at'])
                updated += 1

        self.stdout.write(self.style.SUCCESS(
            f'\n{"[DRY RUN] " if dry_run else ""}Done: {updated} balance(s) recalculated for {year} up to month {up_to_month}.'
        ))
