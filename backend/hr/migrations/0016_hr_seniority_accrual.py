"""Migration: add seniority-based leave accrual fields to HRConfiguration."""
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('hr', '0015_leave_balance'),
    ]

    operations = [
        migrations.AddField(
            model_name='hrconfiguration',
            name='seniority_accrual_enabled',
            field=models.BooleanField(
                default=False,
                help_text='Enable seniority-based leave entitlement tiers',
            ),
        ),
        migrations.AddField(
            model_name='hrconfiguration',
            name='seniority_under_6m_days',
            field=models.IntegerField(
                default=0,
                help_text='Annual leave days for employees with < 6 months tenure (0 = no leave during probation)',
            ),
        ),
        migrations.AddField(
            model_name='hrconfiguration',
            name='seniority_6m_to_1y_days',
            field=models.IntegerField(
                default=7,
                help_text='Annual leave days for employees with 6–12 months tenure',
            ),
        ),
    ]
