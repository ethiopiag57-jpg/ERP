"""
Seed default rejection reasons and demo recruitment data.
Usage: python manage.py seed_recruitment
"""
from django.core.management.base import BaseCommand
from recruitment.models import RejectionReason


DEFAULT_REASONS = [
    ('Underqualified',           0),
    ('Overqualified',            1),
    ('Incomplete application',   2),
    ('Position filled',          3),
    ('Duplicate application',    4),
    ('Failed assessment',        5),
    ('No-show for interview',    6),
    ('Salary expectation mismatch', 7),
    ('Culture fit concerns',     8),
    ('Background check failed',  9),
]


class Command(BaseCommand):
    help = 'Seed default recruitment rejection reasons'

    def handle(self, *args, **options):
        created = 0
        for label, order in DEFAULT_REASONS:
            _, was_created = RejectionReason.objects.get_or_create(
                label=label,
                defaults={'sort_order': order, 'is_active': True},
            )
            if was_created:
                created += 1

        self.stdout.write(self.style.SUCCESS(
            f'Seeded {created} new rejection reason(s). '
            f'Total: {RejectionReason.objects.count()}'
        ))
