# Generated migration — Employee Loans (Lon) and Loan Guarantors (Warent)
from django.db import migrations, models
import django.db.models.deletion
from decimal import Decimal


class Migration(migrations.Migration):

    dependencies = [
        ('hr', '0018_publicholiday_weekend_days'),
    ]

    operations = [
        # ── EmployeeLoan ─────────────────────────────────────────────────────
        migrations.CreateModel(
            name='EmployeeLoan',
            fields=[
                ('id', models.AutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('loan_type', models.CharField(blank=True, default='Salary Advance', max_length=100,
                    help_text='e.g. Salary Advance, Emergency Loan, Housing Loan')),
                ('loan_amount', models.DecimalField(decimal_places=2, max_digits=14,
                    help_text='Total principal disbursed')),
                ('interest_rate', models.DecimalField(decimal_places=2, default=Decimal('0'), max_digits=5,
                    help_text='Annual interest rate (%)')),
                ('total_repaid', models.DecimalField(decimal_places=2, default=Decimal('0'), max_digits=14,
                    help_text='Cumulative amount repaid so far')),
                ('remaining_balance', models.DecimalField(decimal_places=2, default=Decimal('0'), max_digits=14,
                    help_text='Calculated: loan_amount - total_repaid (updated on save)')),
                ('start_date', models.DateField(help_text='Disbursement / start date')),
                ('expected_end_date', models.DateField(blank=True, null=True,
                    help_text='Target repayment completion date')),
                ('installment_amount', models.DecimalField(decimal_places=2, default=Decimal('0'), max_digits=14,
                    help_text='Monthly salary deduction amount')),
                ('installments_total', models.PositiveIntegerField(default=1,
                    help_text='Total number of installment months')),
                ('installments_paid', models.PositiveIntegerField(default=0)),
                ('payment_method', models.CharField(
                    choices=[('cash', 'Cash'), ('bank_transfer', 'Bank Transfer'),
                             ('salary_deduction', 'Salary Deduction')],
                    default='salary_deduction', max_length=20)),
                ('purpose', models.TextField(blank=True)),
                ('status', models.CharField(
                    choices=[('pending', 'Pending'), ('approved', 'Approved'),
                             ('active', 'Active'), ('settled', 'Settled'),
                             ('rejected', 'Rejected'), ('cancelled', 'Cancelled')],
                    default='pending', max_length=20)),
                ('approved_at', models.DateTimeField(blank=True, null=True)),
                ('rejection_reason', models.TextField(blank=True)),
                ('loan_agreement', models.FileField(blank=True, null=True,
                    help_text='Signed loan agreement (PDF)',
                    upload_to='hr/loans/agreements/')),
                ('notes', models.TextField(blank=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('employee', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE,
                    related_name='loans', to='hr.employee')),
                ('approval_manager', models.ForeignKey(blank=True, null=True,
                    on_delete=django.db.models.deletion.SET_NULL,
                    related_name='approved_loans', to='hr.employee',
                    help_text='Manager who authorised this loan')),
            ],
            options={'ordering': ['-created_at'], 'verbose_name': 'Employee Loan'},
        ),
        # ── LoanRepayment ────────────────────────────────────────────────────
        migrations.CreateModel(
            name='LoanRepayment',
            fields=[
                ('id', models.AutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('amount', models.DecimalField(decimal_places=2, max_digits=14)),
                ('payment_date', models.DateField()),
                ('method', models.CharField(
                    choices=[('cash', 'Cash'), ('bank_transfer', 'Bank Transfer'),
                             ('salary_deduction', 'Salary Deduction')],
                    default='salary_deduction', max_length=20)),
                ('note', models.TextField(blank=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('loan', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE,
                    related_name='repayments', to='hr.employeeloan')),
                ('payslip', models.ForeignKey(blank=True, null=True,
                    on_delete=django.db.models.deletion.SET_NULL,
                    related_name='loan_repayments', to='hr.payslip',
                    help_text='Payslip that triggered this deduction')),
            ],
            options={'ordering': ['-payment_date']},
        ),
        # ── LoanGuarantor ────────────────────────────────────────────────────
        migrations.CreateModel(
            name='LoanGuarantor',
            fields=[
                ('id', models.AutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('guarantor_name', models.CharField(max_length=200)),
                ('national_id_passport', models.CharField(blank=True, max_length=100,
                    help_text='National ID or Passport number for legal identification')),
                ('id_copy', models.FileField(blank=True, null=True,
                    help_text='Scanned copy of the guarantor identification document',
                    upload_to='hr/loans/guarantors/')),
                ('home_address', models.TextField(blank=True,
                    help_text='Guarantor residential address')),
                ('workplace_job_title', models.CharField(blank=True, max_length=200,
                    help_text='Guarantor employer / job title - verifies financial stability')),
                ('monthly_income', models.DecimalField(blank=True, decimal_places=2, max_digits=14, null=True,
                    help_text='Guarantor monthly income (for risk assessment)')),
                ('phone', models.CharField(blank=True, max_length=30)),
                ('email', models.EmailField(blank=True)),
                ('relationship_to_employee', models.CharField(blank=True, max_length=100,
                    help_text='e.g. Colleague, Family, Friend')),
                ('secondary_guarantor_name', models.CharField(blank=True, max_length=200,
                    help_text='Backup contact if the primary guarantor is unreachable')),
                ('secondary_phone', models.CharField(blank=True, max_length=30)),
                ('secondary_national_id', models.CharField(blank=True, max_length=100)),
                ('secondary_address', models.TextField(blank=True)),
                ('notes', models.TextField(blank=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('loan', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE,
                    related_name='guarantors', to='hr.employeeloan')),
            ],
            options={'ordering': ['guarantor_name'], 'verbose_name': 'Loan Guarantor'},
        ),
    ]
