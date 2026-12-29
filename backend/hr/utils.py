"""
HR Utility Functions
====================
Shared helpers used by views, management commands, and signals.
"""
from decimal import Decimal


def auto_record_exempt_attendance(employee, shift, date_val):
    """
    Create an AttendanceRecord (status='present') for an employee assigned to
    an exempt-from-sign shift (Boss Shift / no sign-in required).

    Returns:
        (record, created) — the AttendanceRecord instance and a bool
        indicating whether it was newly created (True) or already existed (False).

    Race-safe: uses get_or_create so concurrent requests don't duplicate records.
    """
    from .models import AttendanceRecord

    # Calculate net working hours from shift definition
    start_mins  = shift.start_time.hour * 60 + shift.start_time.minute
    end_mins    = shift.end_time.hour  * 60 + shift.end_time.minute
    gross_mins  = end_mins - start_mins if end_mins > start_mins else (end_mins + 1440 - start_mins)
    net_mins    = max(0, gross_mins - (shift.break_minutes or 0))
    working_hrs = Decimal(str(round(net_mins / 60, 2)))

    record, created = AttendanceRecord.objects.get_or_create(
        employee=employee,
        date=date_val,
        defaults=dict(
            check_in                = shift.start_time,
            check_out               = shift.end_time,
            lunch_out               = shift.lunch_start if shift.split_session else None,
            lunch_in                = shift.lunch_end   if shift.split_session else None,
            working_hours           = working_hrs,
            late_minutes            = 0,
            early_departure_minutes = 0,
            overtime                = Decimal('0'),
            status                  = 'present',
            source                  = 'manual',
            note                    = (
                f'Auto-recorded: exempt shift "{shift.name}". '
                f'No sign-in required for this role.'
            ),
            edited                  = False,
        ),
    )
    return record, created
