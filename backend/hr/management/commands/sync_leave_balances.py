"""
Management Command: sync_leave_balances
========================================
Fixes ALL leave balance records:
  1. Recalculates allocated_days using HR Configuration:
     - Annual leave: base_days + floor(years_of_service / accrual_years) * accrual_days
     - All other types: exactly leave_type.days_allowed (no accrual)
  2. Recalculates used_days by summing approved leave requests for that year

This is the definitive fix command — run it any time balances look wrong.

Usage:
    python manage.py sync_leave_balances
    python manage.py sync_leave_balances --dry-run
    python manage.py sync_leave_balances --year 2026
"""

import datetime
from decimal import Decimal
from django.core.management.base import BaseCommand
from django.db.models import Sum
from hr.models import LeaveRequest, LeaveBalance, LeaveType, Employee, HRConfiguration


class Command(BaseCommand):
    help = 'Fix all leave balance allocated_days and used_days using HR Configuration rules.'

    def add_arguments(self, parser):
        parser.add_argument('--dry-run', action='store_true', default=False)
        parser.add_argument('--year',    type=int, default=None)

    def handle(self, *args, **options):
        dry_run = options['dry_run']
        year    = options['year']

        prefix = '[DRY RUN] ' if dry_run else ''
        self.stdout.write(self.style.HTTP_INFO(f'{prefix}Syncing leave balances…'))

        # Load HR config
        config        = HRConfiguration.objects.first()
        base_days     = config.annual_leave_base_days     if config else 16
        accrual_days  = config.annual_leave_accrual_days  if config else 1
        accrual_years = config.annual_leave_accrual_years if config else 2

        self.stdout.write(
            f'  Config: annual base={base_days}d, accrual=+{accrual_days}d per {accrual_years} yrs'
        )

        leave_types = list(LeaveType.objects.all())
        annual_lt   = next((lt for lt in leave_types if 'annual' in lt.name.lower()), None)

        qs = LeaveBalance.objects.select_related('employee', 'leave_type').all()
        if year:
            qs = qs.filter(year=year)

        alloc_fixed = 0
        used_fixed  = 0
        ok          = 0

        for bal in qs:
            emp = bal.employee
            lt  = bal.leave_type
            y   = bal.year

            # ── Calculate correct allocated_days ──────────────────────────────
            years_of_service = 0
            if emp.hire_date:
                ref = datetime.date(y, 1, 1)
                years_of_service = max(0, (ref - emp.hire_date).days // 365)

            if annual_lt and lt.id == annual_lt.id:
                accrual_bonus   = (years_of_service // accrual_years) * accrual_days
                correct_alloc   = Decimal(str(base_days + accrual_bonus))
            else:
                correct_alloc   = Decimal(str(lt.days_allowed))

            # ── Calculate correct used_days ───────────────────────────────────
            actual_used = Decimal(str(
                LeaveRequest.objects
                .filter(employee=emp, leave_type=lt, status='approved', start_date__year=y)
                .aggregate(t=Sum('days'))['t'] or 0
            ))

            changes = []
            if bal.allocated_days != correct_alloc:
                changes.append(f'alloc {bal.allocated_days}→{correct_alloc}')
            if bal.used_days != actual_used:
                changes.append(f'used {bal.used_days}→{actual_used}')

            if changes:
                self.stdout.write(
                    f'  {"WOULD FIX" if dry_run else "FIX"}: '
                    f'{emp.name:<25} | {lt.name:<22} | yr={y} | {", ".join(changes)}'
                )
                if not dry_run:
                    bal.allocated_days = correct_alloc
                    bal.used_days      = actual_used
                    bal.save(update_fields=['allocated_days', 'used_days', 'updated_at'])
                if 'alloc' in ' '.join(changes): alloc_fixed += 1
                if 'used'  in ' '.join(changes): used_fixed  += 1
            else:
                ok += 1

        self.stdout.write(
            self.style.SUCCESS(
                f'\n{"[DRY RUN] " if dry_run else ""}Done: '
                f'{alloc_fixed} alloc fixed, {used_fixed} used fixed, '
                f'{ok} already correct.'
            )
        )
