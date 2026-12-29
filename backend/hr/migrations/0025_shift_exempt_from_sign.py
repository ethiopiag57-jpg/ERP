"""
Migration: Add exempt_from_sign to Shift model.

Employees assigned to an exempt shift (e.g. "Boss Shift") do not need to
physically sign in/out. Their attendance is automatically recorded as
"present" every working day by the auto_record_exempt_shifts management command.
"""
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('hr', '0024_hrconfiguration_split_session_rules'),
    ]

    operations = [
        migrations.AddField(
            model_name='shift',
            name='exempt_from_sign',
            field=models.BooleanField(
                default=False,
                help_text=(
                    'If True, employees assigned to this shift do NOT need to sign in/out. '
                    'Their attendance is automatically recorded as "present" every working day. '
                    'Designed for managers, bosses, and executives.'
                ),
            ),
        ),
    ]
