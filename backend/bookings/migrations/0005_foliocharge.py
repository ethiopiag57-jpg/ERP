# Generated migration for FolioCharge model

from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ('bookings', '0004_notificationlog'),
    ]

    operations = [
        migrations.CreateModel(
            name='FolioCharge',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('category', models.CharField(
                    choices=[
                        ('restaurant', 'Restaurant'),
                        ('bar', 'Bar'),
                        ('spa', 'Spa'),
                        ('laundry', 'Laundry'),
                        ('minibar', 'Minibar'),
                        ('room_service', 'Room Service'),
                        ('telephone', 'Telephone'),
                        ('parking', 'Parking'),
                        ('other', 'Other'),
                    ],
                    default='other',
                    help_text='Type of charge',
                    max_length=30
                )),
                ('description', models.CharField(help_text='Detailed description of the charge', max_length=200)),
                ('amount', models.DecimalField(decimal_places=2, help_text='Charge amount in USD', max_digits=10)),
                ('charged_at', models.DateTimeField(auto_now_add=True, help_text='When the charge was added')),
                ('notes', models.TextField(blank=True, help_text='Additional notes about this charge')),
                ('added_by', models.ForeignKey(
                    blank=True,
                    help_text='Staff member who added this charge',
                    null=True,
                    on_delete=django.db.models.deletion.SET_NULL,
                    related_name='folio_charges_added',
                    to=settings.AUTH_USER_MODEL
                )),
                ('booking', models.ForeignKey(
                    help_text='The booking this charge belongs to',
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='folio_charges',
                    to='bookings.booking'
                )),
            ],
            options={
                'ordering': ['-charged_at'],
            },
        ),
        migrations.AddIndex(
            model_name='foliocharge',
            index=models.Index(fields=['booking', '-charged_at'], name='bookings_fo_booking_idx'),
        ),
        migrations.AddIndex(
            model_name='foliocharge',
            index=models.Index(fields=['category'], name='bookings_fo_category_idx'),
        ),
    ]
