"""
Migration 0012 — Extended Employee profile fields.
Adds all new columns with blank=True / default so existing rows stay valid.
"""
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('hr', '0011_add_extended_leave_policy'),
    ]

    operations = [
        # ── Name parts ────────────────────────────────────────────────────────
        migrations.AddField('Employee', 'first_name',  models.CharField(max_length=100, blank=True, default='')),
        migrations.AddField('Employee', 'middle_name', models.CharField(max_length=100, blank=True, default='')),
        migrations.AddField('Employee', 'last_name',   models.CharField(max_length=100, blank=True, default='')),

        # ── Personal ─────────────────────────────────────────────────────────
        migrations.AddField('Employee', 'place_of_birth',    models.CharField(max_length=200, blank=True, default='')),
        migrations.AddField('Employee', 'national_id',       models.CharField(max_length=50,  blank=True, default='')),
        migrations.AddField('Employee', 'marital_status',    models.CharField(max_length=20,  blank=True, default='')),
        migrations.AddField('Employee', 'religion',          models.CharField(max_length=20,  blank=True, default='')),
        migrations.AddField('Employee', 'blood_type',        models.CharField(max_length=5,   blank=True, default='')),
        migrations.AddField('Employee', 'disability_status', models.BooleanField(default=False)),

        # ── Contact ──────────────────────────────────────────────────────────
        migrations.AddField('Employee', 'personal_email',  models.EmailField(blank=True, default='')),
        migrations.AddField('Employee', 'phone_alt',       models.CharField(max_length=30,  blank=True, default='')),
        migrations.AddField('Employee', 'work_phone_ext',  models.CharField(max_length=20,  blank=True, default='')),
        migrations.AddField('Employee', 'sub_city_zone',   models.CharField(max_length=200, blank=True, default='')),
        migrations.AddField('Employee', 'emergency_contact_name',  models.CharField(max_length=200, blank=True, default='')),
        migrations.AddField('Employee', 'emergency_contact_phone', models.CharField(max_length=30,  blank=True, default='')),

        # ── Assignment & structure ────────────────────────────────────────────
        migrations.AddField('Employee', 'supervisor', models.ForeignKey(
            to='hr.Employee', null=True, blank=True,
            on_delete=django.db.models.deletion.SET_NULL,
            related_name='subordinates',
        )),
        migrations.AddField('Employee', 'termination_date',   models.DateField(null=True, blank=True)),
        migrations.AddField('Employee', 'probation_end_date', models.DateField(null=True, blank=True)),
        migrations.AddField('Employee', 'confirmation_date',  models.DateField(null=True, blank=True)),
        migrations.AddField('Employee', 'contract_type',    models.CharField(max_length=20,  blank=True, default='')),
        migrations.AddField('Employee', 'employment_type',  models.CharField(max_length=20,  blank=True, default='full_time')),
        migrations.AddField('Employee', 'work_location',    models.CharField(max_length=200, blank=True, default='')),
        migrations.AddField('Employee', 'cost_center_code', models.CharField(max_length=50,  blank=True, default='')),
        migrations.AddField('Employee', 'legal_entity',     models.CharField(max_length=200, blank=True, default='')),

        # ── Payroll ───────────────────────────────────────────────────────────
        migrations.AddField('Employee', 'allowance_transport',  models.DecimalField(max_digits=10, decimal_places=2, default=0)),
        migrations.AddField('Employee', 'allowance_housing',    models.DecimalField(max_digits=10, decimal_places=2, default=0)),
        migrations.AddField('Employee', 'pay_grade_level',      models.CharField(max_length=50, blank=True, default='')),
        migrations.AddField('Employee', 'salary_currency',      models.CharField(max_length=10, blank=True, default='ETB')),
        migrations.AddField('Employee', 'payment_method',       models.CharField(max_length=20, blank=True, default='bank_transfer')),
        migrations.AddField('Employee', 'bank_code',            models.CharField(max_length=50, blank=True, default='')),
        migrations.AddField('Employee', 'bank_account_number',  models.CharField(max_length=50, blank=True, default='')),
        migrations.AddField('Employee', 'bank_branch_name',     models.CharField(max_length=200, blank=True, default='')),
        migrations.AddField('Employee', 'tax_id_tin',           models.CharField(max_length=50, blank=True, default='')),
        migrations.AddField('Employee', 'pension_number',       models.CharField(max_length=50, blank=True, default='')),
        migrations.AddField('Employee', 'prev_pension_number',  models.CharField(max_length=50, blank=True, default='')),
        migrations.AddField('Employee', 'income_tax_exempt',    models.BooleanField(default=False)),
        migrations.AddField('Employee', 'overtime_policy',      models.CharField(max_length=50, blank=True, default='')),

        # ── Audit ─────────────────────────────────────────────────────────────
        migrations.AddField('Employee', 'is_archived', models.BooleanField(default=False)),

        # ── Status choices update ─────────────────────────────────────────────
        migrations.AlterField('Employee', 'status', models.CharField(
            max_length=20,
            choices=[
                ('active','Active'), ('inactive','Inactive'),
                ('on_leave','On Leave'), ('terminated','Terminated'),
                ('probation','Probation'),
            ],
            default='active',
        )),
    ]
