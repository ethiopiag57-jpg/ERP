"""Migration: add LeaveBalance model."""
from decimal import Decimal
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('hr', '0014_custom_attributes'),
    ]

    operations = [
        migrations.CreateModel(
            name='LeaveBalance',
            fields=[
                ('id',            models.AutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('year',          models.PositiveIntegerField(default=2026)),
                ('allocated_days',models.DecimalField(
                    max_digits=5, decimal_places=1, default=Decimal('0'),
                    help_text='Total days allocated for the year (entitlement + carry-over)')),
                ('used_days',     models.DecimalField(
                    max_digits=5, decimal_places=1, default=Decimal('0'),
                    help_text='Days consumed by approved leave requests')),
                ('carry_over',    models.DecimalField(
                    max_digits=5, decimal_places=1, default=Decimal('0'),
                    help_text='Days carried over from previous year')),
                ('updated_at',    models.DateTimeField(auto_now=True)),
                ('employee',      models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='leave_balances', to='hr.employee')),
                ('leave_type',    models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='balances', to='hr.leavetype')),
            ],
            options={
                'ordering': ['employee', 'leave_type', '-year'],
            },
        ),
        migrations.AddConstraint(
            model_name='leavebalance',
            constraint=models.UniqueConstraint(
                fields=['employee', 'leave_type', 'year'],
                name='unique_leave_balance_per_year',
            ),
        ),
    ]
