from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('bookings', '0003_contactmessage_delivery_status'),
    ]

    operations = [
        migrations.CreateModel(
            name='NotificationLog',
            fields=[
                ('id',             models.BigAutoField(auto_created=True, primary_key=True, serialize=False)),
                ('event_type',     models.CharField(max_length=50, choices=[
                    ('booking_new','📅 New Booking'),('booking_cancelled','❌ Booking Cancelled'),
                    ('booking_checkin','✅ Check-In'),('booking_checkout','🚪 Check-Out'),
                    ('contact_new','📬 Contact Message'),('review_new','⭐ New Review'),
                    ('low_inventory','⚠️ Low Inventory'),('custom','🔔 Custom'),
                ])),
                ('title',          models.CharField(max_length=300)),
                ('body',           models.TextField()),
                ('channel',        models.CharField(max_length=20, default='both', choices=[
                    ('telegram','Telegram'),('email','Email'),('both','Email + Telegram'),
                ])),
                ('email_sent',     models.BooleanField(default=False)),
                ('email_error',    models.CharField(max_length=500, blank=True)),
                ('telegram_sent',  models.BooleanField(default=False)),
                ('telegram_error', models.CharField(max_length=500, blank=True)),
                ('suppressed',     models.BooleanField(default=False)),
                ('created_at',     models.DateTimeField(auto_now_add=True)),
            ],
            options={'ordering': ['-created_at']},
        ),
    ]
