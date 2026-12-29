"""
Migration: add PublicHoliday model + weekend_days field on HRConfiguration.
"""
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('hr', '0017_add_leave_accrual_config'),
    ]

    operations = [
        # ── weekend_days on HRConfiguration ───────────────────────────────────
        migrations.AddField(
            model_name='hrconfiguration',
            name='weekend_days',
            field=models.JSONField(
                blank=True,
                default=list,
                help_text='Day-of-week ints (0=Sun … 6=Sat) treated as weekend/off-days',
            ),
        ),

        # ── PublicHoliday model ────────────────────────────────────────────────
        migrations.CreateModel(
            name='PublicHoliday',
            fields=[
                ('id',         models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name',       models.CharField(max_length=200)),
                ('date',       models.DateField(help_text='Full date (YYYY-MM-DD). For recurring holidays use any year — only MM-DD is matched.')),
                ('recurring',  models.BooleanField(default=True, help_text='If True this holiday repeats every year on the same MM-DD.')),
                ('is_active',  models.BooleanField(default=True)),
                ('note',       models.TextField(blank=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
            options={
                'verbose_name': 'Public Holiday',
                'verbose_name_plural': 'Public Holidays',
                'ordering': ['date', 'name'],
            },
        ),
    ]
