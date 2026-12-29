from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('hr', '0021_add_attendance_session_fields'),
    ]

    operations = [
        migrations.AddField(
            model_name='hrconfiguration',
            name='default_weekday_shift',
            field=models.ForeignKey(
                blank=True, null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name='default_weekday_config',
                to='hr.shift',
                help_text='Shift auto-assigned Mon–Fri for every new employee',
            ),
        ),
        migrations.AddField(
            model_name='hrconfiguration',
            name='default_saturday_shift',
            field=models.ForeignKey(
                blank=True, null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name='default_saturday_config',
                to='hr.shift',
                help_text='Shift auto-assigned on Saturdays for every new employee',
            ),
        ),
        migrations.AddField(
            model_name='hrconfiguration',
            name='default_shift_days_ahead',
            field=models.PositiveIntegerField(
                default=90,
                help_text='How many days ahead to auto-assign default shifts when an employee is created',
            ),
        ),
    ]
