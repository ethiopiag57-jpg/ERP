"""
Migration 0024 — Add split session rules to HRConfiguration
"""
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('hr', '0023_add_shift_is_default'),
    ]

    operations = [
        migrations.AddField(
            model_name='hrconfiguration',
            name='split_session_enabled',
            field=models.BooleanField(
                default=True,
                help_text='Apply penalties when an employee misses one session of a split shift',
            ),
        ),
        migrations.AddField(
            model_name='hrconfiguration',
            name='split_session_missed_rule',
            field=models.CharField(
                max_length=20,
                choices=[
                    ('half_day',       'Count as Half Day'),
                    ('full_absent',    'Count as Full Absent'),
                    ('deduction_only', 'Fixed Deduction Only'),
                ],
                default='half_day',
                help_text='Penalty when one session of a split shift is missed',
            ),
        ),
        migrations.AddField(
            model_name='hrconfiguration',
            name='split_session_missed_deduction',
            field=models.DecimalField(
                max_digits=10, decimal_places=2,
                default=50,
                help_text='ETB deduction per missed session (only when rule=deduction_only)',
            ),
        ),
        migrations.AddField(
            model_name='hrconfiguration',
            name='split_session_grace_minutes',
            field=models.IntegerField(
                default=10,
                help_text='Grace window (minutes) for late lunch return before penalty',
            ),
        ),
        migrations.AddField(
            model_name='hrconfiguration',
            name='split_session_lunch_max_minutes',
            field=models.IntegerField(
                default=90,
                help_text='Maximum allowed lunch break duration in minutes',
            ),
        ),
        migrations.AddField(
            model_name='hrconfiguration',
            name='split_session_lunch_over_deduction',
            field=models.DecimalField(
                max_digits=10, decimal_places=2,
                default=20,
                help_text='ETB per extra minute over the maximum lunch duration',
            ),
        ),
    ]
