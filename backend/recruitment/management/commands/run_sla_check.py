"""
Daily SLA enforcement command — flag applications stuck > 5 days in any stage.
Add to cron: 0 6 * * * python manage.py run_sla_check

Usage: python manage.py run_sla_check
"""
from django.core.management.base import BaseCommand
from django.utils import timezone
from recruitment.models import Application, Offer

SLA_DAYS = 5


class Command(BaseCommand):
    help = 'Flag overdue applications (SLA > 5 days) and expire stale offers'

    def handle(self, *args, **options):
        threshold = timezone.now() - timezone.timedelta(days=SLA_DAYS)

        # ── Flag overdue applications ──────────────────────────────────────────
        flagged = Application.objects.filter(
            stage_entered_at__lt=threshold,
            is_overdue=False,
        ).exclude(stage__in=['rejected', 'withdrawn', 'onboarded', 'accepted'])

        count = flagged.update(is_overdue=True)
        self.stdout.write(self.style.WARNING(f'Flagged {count} overdue application(s)'))

        # ── Expire stale offers ────────────────────────────────────────────────
        expired_count = 0
        for offer in Offer.objects.filter(status__in=['sent', 'viewed']):
            if offer.is_expired:
                offer.status     = 'expired'
                offer.expired_at = timezone.now()
                offer.save(update_fields=['status', 'expired_at', 'updated_at'])
                # Return application to final_selection
                app = offer.application
                app.stage            = 'final_selection'
                app.stage_entered_at = timezone.now()
                app.is_overdue       = False
                app.save(update_fields=['stage', 'stage_entered_at', 'is_overdue', 'updated_at'])
                expired_count += 1

        self.stdout.write(self.style.WARNING(f'Expired {expired_count} stale offer(s)'))
        self.stdout.write(self.style.SUCCESS('SLA check complete'))
