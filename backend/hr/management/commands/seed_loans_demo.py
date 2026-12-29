"""
Management command: seed_loans_demo
Usage:
    python manage.py seed_loans_demo           # upsert — safe to re-run
    python manage.py seed_loans_demo --reset   # wipe loans/repayments/guarantors first

Seeds realistic employee loan data including:
  - 6 loans across different employees and statuses
  - Repayment history for active / settled loans
  - Guarantors (primary + secondary) for each loan
"""
import datetime
from decimal import Decimal
from django.core.management.base import BaseCommand
from hr.models import Employee, EmployeeLoan, LoanRepayment, LoanGuarantor


class Command(BaseCommand):
    help = 'Seed HR loan & guarantor demo data'

    def add_arguments(self, parser):
        parser.add_argument(
            '--reset', action='store_true',
            help='Delete all existing loan data before seeding',
        )

    def handle(self, *args, **options):
        if options['reset']:
            self.stdout.write(self.style.WARNING('  Clearing all loan data…'))
            LoanGuarantor.objects.all().delete()
            LoanRepayment.objects.all().delete()
            EmployeeLoan.objects.all().delete()
            self.stdout.write(self.style.WARNING('  Done.\n'))

        # ── Resolve employees ─────────────────────────────────────────────────
        def get_emp(emp_id):
            try:
                return Employee.objects.get(employee_id=emp_id)
            except Employee.DoesNotExist:
                self.stdout.write(self.style.WARNING(
                    f'  Employee {emp_id} not found — run seed_hr_demo first.'
                ))
                return None

        today = datetime.date.today()
        self.stdout.write(self.style.HTTP_INFO('  Seeding loan demo data…\n'))

        loans_created = 0
        repayments_created = 0
        guarantors_created = 0

        # ── LOAN 1: Active salary advance — Abebe (manager) ─────────────────
        emp = get_emp('EMP-001')
        mgr = get_emp('EMP-004')   # Meron is HR Officer — approval manager
        if emp:
            loan, _ = EmployeeLoan.objects.get_or_create(
                employee=emp,
                loan_type='Salary Advance',
                start_date=datetime.date(today.year, today.month - 3 if today.month > 3 else 1, 1),
                defaults=dict(
                    loan_amount=Decimal('30000.00'),
                    interest_rate=Decimal('0.00'),
                    installment_amount=Decimal('5000.00'),
                    installments_total=6,
                    installments_paid=3,
                    total_repaid=Decimal('15000.00'),
                    payment_method='salary_deduction',
                    purpose='Emergency medical expenses for family member',
                    status='active',
                    approval_manager=mgr,
                    approved_at=datetime.datetime(today.year, today.month - 3 if today.month > 3 else 1, 5,
                                                  tzinfo=datetime.timezone.utc),
                    expected_end_date=datetime.date(today.year,
                                                    (today.month + 3) % 12 or 12,
                                                    1),
                    notes='Approved urgently. Deducted from monthly salary.',
                ),
            )
            loan.save()   # recalculates remaining_balance
            loans_created += 1

            # Repayments
            for i in range(3):
                month_offset = today.month - 3 + i
                year_offset = today.year + (month_offset - 1) // 12
                month = ((month_offset - 1) % 12) + 1
                LoanRepayment.objects.get_or_create(
                    loan=loan,
                    payment_date=datetime.date(year_offset, month, 30),
                    defaults=dict(amount=Decimal('5000.00'), method='salary_deduction',
                                  note=f'Auto deduction month {i + 1}'),
                )
                repayments_created += 1

            # Guarantor
            LoanGuarantor.objects.get_or_create(
                loan=loan, guarantor_name='Bekele Girma',
                defaults=dict(
                    national_id_passport='ETH-NID-223344',
                    home_address='Addis Ababa, Bole Sub-City, House No. 47',
                    workplace_job_title='Senior Engineer — Ethio Telecom',
                    monthly_income=Decimal('25000.00'),
                    phone='+251911223344',
                    email='bekele.girma@ethiotelecom.et',
                    relationship_to_employee='Brother',
                    secondary_guarantor_name='Tigist Girma',
                    secondary_phone='+251922334455',
                    secondary_national_id='ETH-NID-334455',
                    secondary_address='Addis Ababa, Kazanchis',
                    notes='Verified employment via Ethio Telecom HR.',
                ),
            )
            guarantors_created += 1

        # ── LOAN 2: Approved housing loan — Sara ─────────────────────────────
        emp = get_emp('EMP-002')
        if emp:
            loan, _ = EmployeeLoan.objects.get_or_create(
                employee=emp,
                loan_type='Housing Loan',
                start_date=datetime.date(today.year, today.month, 1),
                defaults=dict(
                    loan_amount=Decimal('80000.00'),
                    interest_rate=Decimal('5.00'),
                    installment_amount=Decimal('4000.00'),
                    installments_total=20,
                    installments_paid=0,
                    total_repaid=Decimal('0.00'),
                    payment_method='salary_deduction',
                    purpose='Down payment for residential house purchase in Addis Ababa',
                    status='approved',
                    approval_manager=mgr if (mgr := get_emp('EMP-004')) else None,
                    approved_at=datetime.datetime(today.year, today.month, 2,
                                                  tzinfo=datetime.timezone.utc),
                    expected_end_date=datetime.date(today.year + 1, today.month, 1),
                    notes='Requires two guarantors. Agreement signed and filed.',
                ),
            )
            loan.save()
            loans_created += 1

            # Two guarantors for the housing loan
            for g in [
                dict(
                    guarantor_name='Alemu Tadesse',
                    national_id_passport='ETH-NID-556677',
                    home_address='Addis Ababa, Kazanchis, House No. 12',
                    workplace_job_title='Branch Manager — CBE Kazanchis',
                    monthly_income=Decimal('35000.00'),
                    phone='+251922556677',
                    email='alemu.tadesse@cbe.com.et',
                    relationship_to_employee='Father',
                    secondary_guarantor_name='Tigist Alemu',
                    secondary_phone='+251933667788',
                    secondary_national_id='ETH-NID-667788',
                    secondary_address='Addis Ababa, Sidist Kilo',
                    notes='Senior bank employee — high income verified.',
                ),
                dict(
                    guarantor_name='Hiwot Kebede',
                    national_id_passport='ETH-NID-778899',
                    home_address='Addis Ababa, Bole, Medhanialem Area',
                    workplace_job_title='Accountant — Hotel Sheraton Addis',
                    monthly_income=Decimal('22000.00'),
                    phone='+251944778899',
                    email='hiwot.kebede@sheraton.com',
                    relationship_to_employee='Colleague / Friend',
                    secondary_guarantor_name='',
                    secondary_phone='',
                    secondary_national_id='',
                    secondary_address='',
                    notes='',
                ),
            ]:
                LoanGuarantor.objects.get_or_create(
                    loan=loan, guarantor_name=g['guarantor_name'], defaults=g
                )
                guarantors_created += 1

        # ── LOAN 3: Settled emergency loan — Dawit ────────────────────────────
        emp = get_emp('EMP-003')
        if emp:
            start = datetime.date(today.year - 1, today.month, 1)
            loan, _ = EmployeeLoan.objects.get_or_create(
                employee=emp,
                loan_type='Emergency Loan',
                start_date=start,
                defaults=dict(
                    loan_amount=Decimal('20000.00'),
                    interest_rate=Decimal('0.00'),
                    installment_amount=Decimal('5000.00'),
                    installments_total=4,
                    installments_paid=4,
                    total_repaid=Decimal('20000.00'),
                    payment_method='salary_deduction',
                    purpose='Vehicle repair after accident',
                    status='settled',
                    approved_at=datetime.datetime(today.year - 1, today.month, 3,
                                                  tzinfo=datetime.timezone.utc),
                    expected_end_date=datetime.date(today.year, today.month, 1),
                    notes='Fully repaid. Closed.',
                ),
            )
            loan.save()
            loans_created += 1

            for i in range(4):
                m = ((start.month + i - 1) % 12) + 1
                y = start.year + (start.month + i - 1) // 12
                LoanRepayment.objects.get_or_create(
                    loan=loan,
                    payment_date=datetime.date(y, m, 28),
                    defaults=dict(amount=Decimal('5000.00'), method='salary_deduction',
                                  note=f'Instalment {i + 1}/4'),
                )
                repayments_created += 1

            LoanGuarantor.objects.get_or_create(
                loan=loan, guarantor_name='Marta Haile',
                defaults=dict(
                    national_id_passport='ETH-NID-889900',
                    home_address='Addis Ababa, Piassa, Near St. George Church',
                    workplace_job_title='Teacher — Sandford International School',
                    monthly_income=Decimal('18000.00'),
                    phone='+251933889900',
                    email='marta.haile@sandford.edu.et',
                    relationship_to_employee='Spouse',
                    notes='Joint household income confirmed.',
                ),
            )
            guarantors_created += 1

        # ── LOAN 4: Pending application — Meron ─────────────────────────────
        emp = get_emp('EMP-004')
        if emp:
            loan, _ = EmployeeLoan.objects.get_or_create(
                employee=emp,
                loan_type='Education Loan',
                start_date=today,
                defaults=dict(
                    loan_amount=Decimal('50000.00'),
                    interest_rate=Decimal('3.00'),
                    installment_amount=Decimal('3000.00'),
                    installments_total=18,
                    installments_paid=0,
                    total_repaid=Decimal('0.00'),
                    payment_method='bank_transfer',
                    purpose='MBA tuition fees — Addis Ababa University School of Business',
                    status='pending',
                    notes='Application submitted 2026-07-20. Awaiting HR Director approval.',
                ),
            )
            loan.save()
            loans_created += 1

            LoanGuarantor.objects.get_or_create(
                loan=loan, guarantor_name='Worku Bekele',
                defaults=dict(
                    national_id_passport='ETH-NID-990011',
                    home_address='Addis Ababa, Sarbet, House No. 33',
                    workplace_job_title='Director — Ministry of Finance',
                    monthly_income=Decimal('45000.00'),
                    phone='+251944990011',
                    email='worku.bekele@mof.gov.et',
                    relationship_to_employee='Father',
                    secondary_guarantor_name='Azeb Worku',
                    secondary_phone='+251955001122',
                    secondary_national_id='ETH-NID-001122',
                    secondary_address='Addis Ababa, Sarbet',
                    notes='Government employee with verified salary.',
                ),
            )
            guarantors_created += 1

        # ── LOAN 5: Rejected loan — Kebede ───────────────────────────────────
        emp = get_emp('EMP-005')
        if emp:
            loan, _ = EmployeeLoan.objects.get_or_create(
                employee=emp,
                loan_type='Salary Advance',
                start_date=datetime.date(today.year, max(today.month - 1, 1), 15),
                defaults=dict(
                    loan_amount=Decimal('15000.00'),
                    interest_rate=Decimal('0.00'),
                    installment_amount=Decimal('3000.00'),
                    installments_total=5,
                    installments_paid=0,
                    total_repaid=Decimal('0.00'),
                    payment_method='salary_deduction',
                    purpose='Home furniture purchase',
                    status='rejected',
                    rejection_reason='Outstanding loan balance from 2024 not fully settled. Reapply after 3 months.',
                    notes='Second loan application this year — policy limits to one active loan.',
                ),
            )
            loan.save()
            loans_created += 1

        # ── LOAN 6: Active loan — Tigist (part salary deduction) ─────────────
        emp = get_emp('EMP-006')
        mgr4 = get_emp('EMP-004')
        if emp:
            loan, _ = EmployeeLoan.objects.get_or_create(
                employee=emp,
                loan_type='Salary Advance',
                start_date=datetime.date(today.year, max(today.month - 2, 1), 1),
                defaults=dict(
                    loan_amount=Decimal('10000.00'),
                    interest_rate=Decimal('0.00'),
                    installment_amount=Decimal('2000.00'),
                    installments_total=5,
                    installments_paid=2,
                    total_repaid=Decimal('4000.00'),
                    payment_method='salary_deduction',
                    purpose='Laptop purchase for home use / remote work',
                    status='active',
                    approval_manager=mgr4,
                    approved_at=datetime.datetime(today.year,
                                                  max(today.month - 2, 1), 3,
                                                  tzinfo=datetime.timezone.utc),
                    expected_end_date=datetime.date(today.year,
                                                    min(today.month + 3, 12), 1),
                    notes='Small tech loan. Two instalments paid on time.',
                ),
            )
            loan.save()
            loans_created += 1

            for i in range(2):
                m = ((max(today.month - 2, 1) + i - 1) % 12) + 1
                y = today.year + (max(today.month - 2, 1) + i - 1) // 12
                LoanRepayment.objects.get_or_create(
                    loan=loan,
                    payment_date=datetime.date(y, m, 30),
                    defaults=dict(amount=Decimal('2000.00'), method='salary_deduction',
                                  note=f'Auto deduction {i + 1}/5'),
                )
                repayments_created += 1

            LoanGuarantor.objects.get_or_create(
                loan=loan, guarantor_name='Haile Worku',
                defaults=dict(
                    national_id_passport='ETH-NID-112233',
                    home_address='Addis Ababa, CMC, House No. 8',
                    workplace_job_title='Supervisor — Ethio Airlines Ground Services',
                    monthly_income=Decimal('20000.00'),
                    phone='+251966112233',
                    email='haile.worku@ethiopianairlines.com',
                    relationship_to_employee='Father',
                    notes='Stable employment at national airline.',
                ),
            )
            guarantors_created += 1

        # ── Summary ───────────────────────────────────────────────────────────
        total_loans = EmployeeLoan.objects.count()
        self.stdout.write('\n' + self.style.SUCCESS(
            '  ╔══════════════════════════════════════════╗\n'
            '  ║   LOAN SEED COMPLETED SUCCESSFULLY        ║\n'
            '  ╠══════════════════════════════════════════╣\n'
            f'  ║  Loans created    : {loans_created:<22} ║\n'
            f'  ║  Total in DB      : {total_loans:<22} ║\n'
            f'  ║  Repayments       : {repayments_created:<22} ║\n'
            f'  ║  Guarantors       : {guarantors_created:<22} ║\n'
            '  ╚══════════════════════════════════════════╝\n'
        ))
        self.stdout.write(
            '  Run with --reset to clear and re-seed: '
            'python manage.py seed_loans_demo --reset\n'
        )
