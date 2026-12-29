"""
Seed demo recruitment data for development/testing.
Usage: python manage.py seed_recruitment_demo
"""
from django.core.management.base import BaseCommand
from django.utils import timezone
from django.contrib.auth import get_user_model
from decimal import Decimal

User = get_user_model()


class Command(BaseCommand):
    help = 'Seed demo recruitment data (requisitions, vacancies, candidates, applications)'

    def handle(self, *args, **options):
        from hr.models import Department
        from recruitment.models import (
            Requisition, Vacancy, Candidate, Application, RejectionReason,
        )

        # Get or create a staff user to act as submitter
        user = User.objects.filter(role__in=['hr_manager', 'hr_officer', 'admin']).first()
        if not user:
            self.stdout.write(self.style.ERROR('No HR/admin user found. Create one first.'))
            return

        dept = Department.objects.first()
        if not dept:
            self.stdout.write(self.style.ERROR('No departments found. Run seed_hr_demo first.'))
            return

        # ── Requisitions ───────────────────────────────────────────────────────
        req1, _ = Requisition.objects.get_or_create(
            job_title='Front Desk Officer',
            defaults=dict(
                department=dept, justification='Expanding front office team for peak season.',
                salary_min=Decimal('10000'), salary_max=Decimal('14000'),
                status='approved', submitted_by=user,
                hr_reviewed_by=user, hr_reviewed_at=timezone.now(),
                finance_reviewed_by=user, finance_reviewed_at=timezone.now(),
            ),
        )
        req2, _ = Requisition.objects.get_or_create(
            job_title='Night Auditor',
            defaults=dict(
                department=dept, justification='Night audit coverage required.',
                salary_min=Decimal('8000'), salary_max=Decimal('11000'),
                status='pending_finance', submitted_by=user,
                hr_reviewed_by=user, hr_reviewed_at=timezone.now(),
            ),
        )

        # ── Vacancies ──────────────────────────────────────────────────────────
        vac1, _ = Vacancy.objects.get_or_create(
            requisition=req1,
            defaults=dict(
                job_title=req1.job_title,
                description='We are looking for a friendly and professional Front Desk Officer to join our team at Bloom Addis Hotel.',
                requirements='1+ years experience in hospitality. Excellent communication skills. Fluent in Amharic and English.',
                salary_min=req1.salary_min, salary_max=req1.salary_max,
                department=dept, status='published',
                published_at=timezone.now() - timezone.timedelta(days=5),
                published_by=user,
                publish_channels=['linkedin', 'indeed', 'careers'],
            ),
        )

        # ── Candidates & Applications ──────────────────────────────────────────
        demo_candidates = [
            dict(full_name='Abebe Kebede',   email='abebe.kebede@gmail.com',   phone='+251911111111', stage='cv_screening'),
            dict(full_name='Sara Haile',      email='sara.haile@gmail.com',     phone='+251922222222', stage='cv_screening'),
            dict(full_name='Dawit Tesfaye',   email='dawit.tesfaye@gmail.com',  phone='+251933333333', stage='assessment'),
            dict(full_name='Meron Alemu',     email='meron.alemu@gmail.com',    phone='+251944444444', stage='interview'),
            dict(full_name='Yonas Girma',     email='yonas.girma@gmail.com',    phone='+251955555555', stage='rejected',
                 rejection_reason='Underqualified'),
        ]

        created_apps = 0
        for c_data in demo_candidates:
            stage = c_data.pop('stage')
            rejection_reason = c_data.pop('rejection_reason', '')
            candidate, _ = Candidate.objects.get_or_create(
                email=c_data['email'], defaults=c_data
            )
            app, app_created = Application.objects.get_or_create(
                vacancy=vac1, candidate=candidate,
                defaults=dict(
                    stage=stage,
                    rejection_reason=rejection_reason,
                    stage_entered_at=timezone.now() - timezone.timedelta(days=2),
                    parsed_data={
                        'full_name': candidate.full_name,
                        'email': candidate.email,
                        'phone': candidate.phone,
                        'employment_history': [
                            {'employer': 'Sheraton Hotel', 'title': 'Receptionist', 'start': '2022-01', 'end': '2024-06'}
                        ],
                    },
                    ack_sent_at=timezone.now() - timezone.timedelta(days=2),
                ),
            )
            if app_created:
                created_apps += 1

        self.stdout.write(self.style.SUCCESS(
            f'Demo data seeded: '
            f'{Requisition.objects.count()} requisitions, '
            f'{Vacancy.objects.count()} vacancies, '
            f'{Candidate.objects.count()} candidates, '
            f'{Application.objects.count()} applications '
            f'({created_apps} new)'
        ))
