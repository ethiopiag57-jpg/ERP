"""
Management command: send check-in reminder emails.

Run daily via cron or Windows Task Scheduler:
  python manage.py send_checkin_reminders

Cron example (every day at 9:00 AM Addis Ababa time):
  0 9 * * * /path/to/venv/python /path/to/backend/manage.py send_checkin_reminders

Windows Task Scheduler:
  Action: python manage.py send_checkin_reminders
  Trigger: Daily at 9:00 AM
"""
from datetime import date, timedelta
from django.core.management.base import BaseCommand
from bookings.models import Booking
from hotel_backend.email_service import send_checkin_reminder


class Command(BaseCommand):
    help = 'Send check-in reminder emails to guests arriving tomorrow.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--dry-run', action='store_true',
            help='Print who would be emailed without actually sending.',
        )
        parser.add_argument(
            '--days-ahead', type=int, default=1,
            help='How many days before check-in to send the reminder (default: 1).',
        )

    def handle(self, *args, **options):
        days_ahead = options['days_ahead']
        dry_run    = options['dry_run']
        target_date = date.today() + timedelta(days=days_ahead)

        bookings = Booking.objects.filter(
            check_in=target_date,
            status__in=['confirmed', 'pending'],
            guest_email__isnull=False,
        ).exclude(guest_email='')

        self.stdout.write(
            f'Found {bookings.count()} booking(s) checking in on {target_date}.'
        )

        sent = 0
        for booking in bookings:
            if dry_run:
                self.stdout.write(
                    f'  [DRY-RUN] Would send to {booking.guest_email} '
                    f'({booking.confirmation_code} — {booking.room_name})'
                )
            else:
                send_checkin_reminder(booking)
                self.stdout.write(
                    self.style.SUCCESS(
                        f'  ✉ Sent to {booking.guest_email} ({booking.confirmation_code})'
                    )
                )
                sent += 1

        if not dry_run:
            self.stdout.write(
                self.style.SUCCESS(f'\nDone. {sent} reminder(s) sent.')
            )
